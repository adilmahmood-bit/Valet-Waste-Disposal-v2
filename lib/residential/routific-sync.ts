import { createHash } from "node:crypto";
import { accessFlagLabel, residential } from "@/config/residential";
import { db, must, type AddressRow } from "./db";
import { buildRoute, type Stop } from "./routes";
import { addDays, dayName, formatLong, pickupOfRollIn, rollInDate, todaySD, weekdayIndex } from "./schedule";
import {
  assignDriver,
  createOrders,
  createRoute,
  deleteOrder,
  getOrder,
  getTimeline,
  listDrivers,
  listRoutes,
  publishRoutes,
  RoutificError,
  routificConfigured,
  scheduleOrders,
  sequenceRoute,
  updateOrder,
  type RoutificOrderInput,
  type RoutificRouteSummary,
} from "./routific";
import { decryptGateCode } from "./crypto";
import { loopOrder } from "./loop-order";
import { sendEmail } from "./email";

// Keeps Routific in step with our schedule: two orders per property per trash day, the evening
// roll-out (kind "rollout", the night before) and the roll-in after pickup (kind "rollin", on
// pickup day, or Sunday after a Saturday pickup). Our route builder (holidays, pauses, plan dates) decides who is due; this creates
// missing orders, updates changed ones and deletes ones no longer due. Safe to run any number of
// times. Never touches dates before today.

export type SyncLine = { label: string; addressId: string; detail?: string };
export type DaySync = {
  rollOutDate: string;
  pickupDate: string;
  create: SyncLine[];
  update: SyncLine[];
  remove: SyncLine[];
  keep: SyncLine[];
  errors: string[];
};
export type SyncResult = { dryRun: boolean; days: DaySync[]; routing?: string[]; ranAt: string };

type OrderRow = {
  id: string;
  address_id: string;
  pickup_date: string;
  customer_order_number: string;
  order_uuid: string | null;
  routific_order_number: string | null;
  routific_status: string | null;
  payload_hash: string | null;
  created_at: string;
  manual: boolean;
};

type Kind = "rollout" | "rollin";

const DONE = ["delivered", "missed"];

// Driver-facing basics shared by both kinds of stop.
function stopBasics(stop: Stop) {
  const { address, customer, gateCode } = stop;
  const { stopSeconds } = residential.routific;
  // "5966 Baja Dr (front house)": the bracket note goes to the driver, not to the map lookup.
  const unit = address.street.match(/\(([^)]*)\)/)?.[1];
  const street = address.street.replace(/\s*\([^)]*\)\s*/g, " ").trim();
  return {
    name: customer.name,
    cans: `${address.bins} ${address.bins === 1 ? "can" : "cans"}`,
    location: { address: `${street}, ${address.city}, CA ${address.zip}` },
    duration: stopSeconds.base + stopSeconds.perBin * address.bins,
    extra: [
      unit ? `Which one: ${unit}` : null,
      gateCode ? `Gate code: ${gateCode}` : null,
      address.access_flags.length ? `Access: ${address.access_flags.map(accessFlagLabel).join(", ")}` : null,
      address.access_notes ? `Notes: ${address.access_notes}` : null,
    ],
  };
}

export function orderFor(stop: Stop): RoutificOrderInput {
  const b = stopBasics(stop);
  const lines = [
    `ROLL OUT ${b.cans} for trash pickup ${formatLong(stop.pickupDate)}.`,
    stop.sub?.plan === "push_out" ? "Roll-out only plan: we do NOT bring these back." : `Roll-in after pickup is a separate stop ${rollInDate(stop.pickupDate) === stop.pickupDate ? "tomorrow" : `on ${dayName(rollInDate(stop.pickupDate))}`}.`,
    ...b.extra,
  ];
  return {
    name: b.name,
    locations: [b.location],
    duration: b.duration,
    instructions: lines.filter(Boolean).join("\n"),
    // No time window: Routific orders roll-outs purely by shortest drive.
    customerOrderNumber: `${stop.address.id}:${stop.pickupDate}`,
    deliveryDate: stop.visitDate,
  };
}

// The roll-in on pickup day (Sunday after a Saturday pickup). Same external ID format as a roll-in added by hand on the dashboard,
// so the two can't both exist (the unique index on address, pickup date and kind).
export function rollInOrderFor(stop: Stop): RoutificOrderInput {
  const b = stopBasics(stop);
  const lines = [
    `ROLL IN ${b.cans}: bring them back from the curb to their spot after ${stop.pickupDate === stop.visitDate ? "today" : dayName(stop.pickupDate)}'s trash pickup.`,
    "If the cans haven't been emptied yet, mark this stop missed and note it.",
    ...b.extra,
  ];
  return {
    name: b.name,
    locations: [b.location],
    duration: b.duration,
    instructions: lines.filter(Boolean).join("\n"),
    // No time window: Routific orders roll-ins purely by shortest drive.
    customerOrderNumber: `${stop.address.id}:${stop.pickupDate}:rollin`,
    deliveryDate: stop.visitDate,
  };
}

const hashOf = (o: RoutificOrderInput) => createHash("sha256").update(JSON.stringify(o)).digest("hex");
const KIND_LABEL: Record<Kind, string> = { rollout: "Roll-out", rollin: "Roll-in" };
const label = (s: Stop, kind: Kind) => `${KIND_LABEL[kind]}: ${s.address.street}, ${s.address.zip} (${s.customer.name})`;
const msg = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 500);

// "HH:MM" now in San Diego.
const nowTimeSD = () =>
  new Date().toLocaleTimeString("en-GB", { timeZone: "America/Los_Angeles", hour: "2-digit", minute: "2-digit", hour12: false });

export async function syncRoutific({ dryRun = false, from = todaySD() }: { dryRun?: boolean; from?: string } = {}): Promise<SyncResult> {
  if (!dryRun && !routificConfigured()) throw new Error("Routific isn't set up: ROUTIFIC_API_TOKEN and ROUTIFIC_WORKSPACE_UUID are needed.");
  const today = todaySD();
  const start = from < today ? today : from;
  const days: DaySync[] = [];
  for (let i = 0; i <= residential.routific.daysAhead; i++) {
    days.push(await syncDay(addDays(start, i), dryRun));
  }
  // Today's stops all go on today's one route, published to the driver app.
  const routing = dryRun ? [] : await routeAndPublish(today, null, { alert: true });
  return { dryRun, days, routing, ranAt: new Date().toISOString() };
}

type DayOptions = { only?: Set<string>; remove?: boolean; kinds?: Kind[] };

// One day: that evening's roll-outs (for the next day's pickup) and that day's roll-ins (after
// its pickup). `only` limits it to some properties and `kinds` to one kind of stop (the
// dashboard's "push selected" sends roll-outs only); `remove: false` leaves orders that are no
// longer due alone. One-off stops added on the dashboard (manual) are never removed.
async function syncDay(date: string, dryRun: boolean, { only, remove = true, kinds = ["rollout", "rollin"] }: DayOptions = {}): Promise<DaySync> {
  const pickupDate = addDays(date, 1);
  const day: DaySync = { rollOutDate: date, pickupDate, create: [], update: [], remove: [], keep: [], errors: [] };
  const route = await buildRoute(date);
  const pick = (s: Stop) => !s.paused && (!only || only.has(s.address.id));

  if (kinds.includes("rollout")) {
    await syncKind(day, "rollout", pickupDate, date, route.out.filter((s) => s.pickupDate === pickupDate && pick(s)), dryRun, remove);
  }
  if (kinds.includes("rollin")) {
    // Today's roll-ins only while their window is still open; after it, a new stop would be stale.
    const open = date > todaySD() || nowTimeSD() < residential.routific.rollInWindow.end;
    // Each pickup whose cans come back today: none on a Saturday, and Saturday's on a Sunday.
    const pickups = [addDays(date, -1), date].filter((p) => rollInDate(p) === date);
    for (const p of open ? pickups : []) await syncKind(day, "rollin", p, date, route.back.filter((s) => s.pickupDate === p && pick(s)), dryRun, remove);
  }
  return day;
}

async function syncKind(day: DaySync, kind: Kind, pickupDate: string, deliveryDate: string, due: Stop[], dryRun: boolean, remove: boolean) {
  const build = kind === "rollout" ? orderFor : rollInOrderFor;
  const rows = must(
    await db().from("res_routific_orders").select("*").eq("pickup_date", pickupDate).eq("kind", kind).is("deleted_at", null),
  ) as OrderRow[];
  const rowFor = new Map(rows.map((r) => [r.address_id, r]));
  const dueIds = new Set(due.map((s) => s.address.id));

  // Our row only says what we sent. If the order was deleted in Routific since, matching on the
  // row alone would report it as "already there" forever, so check each due one still exists
  // (and pick up its current status). A missing one is created again below.
  const gone = new Set<string>();
  for (const stop of due) {
    const row = rowFor.get(stop.address.id);
    if (!row?.order_uuid || DONE.includes(row.routific_status ?? "") || (row.manual && kind === "rollin")) continue;
    try {
      const remote = await getOrder(row.order_uuid);
      if (remote.status && remote.status !== row.routific_status) {
        row.routific_status = remote.status;
        // A finished stop is saved by catchUpVisits, together with its visit.
        if (!dryRun && !DONE.includes(remote.status)) await db().from("res_routific_orders").update({ routific_status: remote.status, updated_at: new Date().toISOString() }).eq("id", row.id);
      }
    } catch (e) {
      // Any other failure (network, Routific down): carry on with what we have.
      if (e instanceof RoutificError && e.status === 404) gone.add(row.id);
    }
  }

  // Work out what to do.
  const toCreate: { stop: Stop; order: RoutificOrderInput; row?: OrderRow }[] = [];
  const toUpdate: { stop: Stop; order: RoutificOrderInput; row: OrderRow }[] = [];
  for (const stop of due) {
    const order = build(stop);
    const row = rowFor.get(stop.address.id);
    const line = { label: label(stop, kind), addressId: stop.address.id };
    if (row && !row.order_uuid && Date.now() - new Date(row.created_at).getTime() < 120_000) {
      // Another sync claimed it moments ago and is still talking to Routific.
      day.keep.push({ ...line, detail: "being created" });
    } else if (row?.manual && kind === "rollin") {
      // A roll-in already added by hand (its own window and notes): leave it as it is.
      day.keep.push({ ...line, detail: "added by hand" });
    } else if (!row || !row.order_uuid || gone.has(row.id)) {
      toCreate.push({ stop, order, row });
      day.create.push({ ...line, detail: !row ? undefined : gone.has(row.id) ? `${row.routific_order_number ?? "order"} was missing in Routific` : "retry" });
    } else if (DONE.includes(row.routific_status ?? "")) {
      day.keep.push({ ...line, detail: row.routific_status ?? undefined });
    } else if (row.payload_hash !== hashOf(order)) {
      toUpdate.push({ stop, order, row });
      day.update.push(line);
    } else {
      day.keep.push(line);
    }
  }
  // Stops added by hand on the dashboard (manual) are never removed by the sync.
  const toRemove = remove ? rows.filter((r) => !dueIds.has(r.address_id) && !r.manual) : [];
  for (const r of toRemove) {
    const done = DONE.includes(r.routific_status ?? "");
    (done ? day.keep : day.remove).push({
      label: `${KIND_LABEL[kind]}: ${r.customer_order_number}`,
      addressId: r.address_id,
      detail: done ? `${r.routific_status}, no longer due` : undefined,
    });
  }
  if (dryRun) return;

  // Create: claim a row first (the unique index stops a second sync running at the same time),
  // then send every new order in one request and match the replies by customerOrderNumber.
  const claimed: { order: RoutificOrderInput; rowId: string }[] = [];
  for (const { stop, order, row } of toCreate) {
    if (row) {
      claimed.push({ order, rowId: row.id });
      continue;
    }
    const ins = await db()
      .from("res_routific_orders")
      .insert({ address_id: stop.address.id, kind, pickup_date: pickupDate, delivery_date: deliveryDate, customer_order_number: order.customerOrderNumber })
      .select("id")
      .maybeSingle();
    if (ins.error) {
      day.errors.push(`${label(stop, kind)}: skipped, another sync is creating it (${ins.error.message})`);
      continue;
    }
    claimed.push({ order, rowId: (ins.data as { id: string }).id });
  }
  if (claimed.length) {
    try {
      const created = await createOrders(claimed.map((c) => c.order));
      const byNumber = new Map(created.map((o) => [o.customerOrderNumber, o]));
      for (const c of claimed) {
        const o = byNumber.get(c.order.customerOrderNumber);
        const update = o
          ? { order_uuid: o.uuid, routific_order_number: o.routificOrderNumber, routific_status: o.status, payload_hash: hashOf(c.order), last_error: null }
          : { last_error: "Routific didn't return this order" };
        if (!o) day.errors.push(`${c.order.customerOrderNumber}: Routific didn't return this order`);
        await db().from("res_routific_orders").update({ ...update, updated_at: new Date().toISOString() }).eq("id", c.rowId);
      }
    } catch (e) {
      day.errors.push(`Creating ${claimed.length} ${KIND_LABEL[kind].toLowerCase()} orders failed: ${msg(e)}`);
      await db().from("res_routific_orders").update({ last_error: msg(e), updated_at: new Date().toISOString() }).in("id", claimed.map((c) => c.rowId));
    }
  }

  for (const { stop, order, row } of toUpdate) {
    try {
      await updateOrder(row.order_uuid!, order);
      await db().from("res_routific_orders").update({ payload_hash: hashOf(order), last_error: null, updated_at: new Date().toISOString() }).eq("id", row.id);
    } catch (e) {
      day.errors.push(`Updating ${label(stop, kind)} failed: ${msg(e)}`);
      await db().from("res_routific_orders").update({ last_error: msg(e), updated_at: new Date().toISOString() }).eq("id", row.id);
    }
  }

  for (const r of toRemove) {
    if (DONE.includes(r.routific_status ?? "")) continue;
    try {
      if (r.order_uuid) await deleteOrder(r.order_uuid);
      await db().from("res_routific_orders").update({ deleted_at: new Date().toISOString(), last_error: null, updated_at: new Date().toISOString() }).eq("id", r.id);
    } catch (e) {
      day.errors.push(`Removing ${r.customer_order_number} failed: ${msg(e)}`);
      await db().from("res_routific_orders").update({ last_error: msg(e), updated_at: new Date().toISOString() }).eq("id", r.id);
    }
  }
}

// For the admin page: orders we know about from yesterday on.
export async function recentOrders() {
  return must(
    await db()
      .from("res_routific_orders")
      .select("id, kind, notes, pickup_date, delivery_date, customer_order_number, order_uuid, routific_order_number, routific_status, eta, last_error, deleted_at, updated_at, address:res_addresses(street, zip)")
      .gte("pickup_date", addDays(todaySD(), -1))
      .order("pickup_date")
      .order("created_at"),
  ) as unknown as {
    id: string;
    kind: string;
    notes: string | null;
    eta: string | null;
    pickup_date: string;
    delivery_date: string;
    customer_order_number: string;
    order_uuid: string | null;
    routific_order_number: string | null;
    routific_status: string | null;
    last_error: string | null;
    deleted_at: string | null;
    updated_at: string;
    address: { street: string; zip: string } | null;
  }[];
}

// ---------- dispatch dashboard ----------

// Sends the chosen stops for one day (roll-outs that evening and roll-ins after that day's
// pickup), creating or updating them, then puts them on that day's route and publishes it.
export type StopPick = { rollout: string[]; rollin: string[] };

export async function pushStops(date: string, pick: StopPick) {
  if (!routificConfigured()) throw new Error("Routific isn't set up.");
  if (date < todaySD()) throw new Error("That date has passed.");
  const day: DaySync = { rollOutDate: date, pickupDate: addDays(date, 1), create: [], update: [], remove: [], keep: [], errors: [] };
  for (const kind of ["rollin", "rollout"] as Kind[]) {
    if (!pick[kind].length) continue;
    const d = await syncDay(date, false, { only: new Set(pick[kind]), remove: false, kinds: [kind] });
    day.create.push(...d.create);
    day.update.push(...d.update);
    day.keep.push(...d.keep);
    day.errors.push(...d.errors);
  }
  const routing = await routeAndPublish(date, pick);
  return { ...day, routing };
}

// Kept for older callers: roll-outs only.
export async function pushRollouts(rollOutDate: string, addressIds: string[]) {
  return pushStops(rollOutDate, { rollout: addressIds, rollin: [] });
}

// Creating an order only puts it in Routific's "unscheduled" list; the driver sees nothing until
// it is on a route and the route is published. This does both: it puts that day's stops (all of
// them, or the chosen ones) on ONE route for the day, making that route if there isn't one yet,
// then publishes the day. If the day's route is locked (the driver app opened it), it makes a
// new route and moves all the day's unfinished stops onto it, so there is still one route to
// drive. A stop that can't be placed is reported (and, from the sync, emailed to Adil).
// Returns notes ("!" = a problem).
type RouteRow = { id: string; order_uuid: string | null; routific_order_number: string | null; routific_status: string | null };
async function routeAndPublish(date: string, pick: StopPick | null, { alert = false }: { alert?: boolean } = {}): Promise<string[]> {
  const notes: string[] = [];
  let q = db()
    .from("res_routific_orders")
    .select("id, kind, address_id, order_uuid, routific_order_number, routific_status")
    .eq("delivery_date", date)
    .is("deleted_at", null);
  if (pick) q = q.in("address_id", [...pick.rollin, ...pick.rollout]);
  const all = must(await q) as (RouteRow & { kind: string; address_id: string })[];
  const rows = pick ? all.filter((r) => pick[r.kind as Kind]?.includes(r.address_id)) : all;
  const live = rows.filter((r) => r.order_uuid && !DONE.includes(r.routific_status ?? ""));
  if (!live.length) return notes;

  const problem = async (text: string, stops: RouteRow[]) => {
    notes.push(`! ${text}`);
    if (alert) await alertUnrouted(date, text, stops);
  };

  try {
    const unscheduled: typeof live = [];
    for (const r of live) {
      const o = await getOrder(r.order_uuid!).catch(() => null);
      if (o && !o.isScheduled && !DONE.includes(o.status)) unscheduled.push(r);
    }
    if (!unscheduled.length) return notes;

    const nums = unscheduled.map((r) => r.routific_order_number).join(", ");
    const locked = (e: unknown) => e instanceof RoutificError && e.status === 400 && e.body.includes("ROUTE_LOCKED");
    const schedule = (stops: RouteRow[], uuid: string) => scheduleOrders(date, stops.map((r) => r.order_uuid!), [uuid]);

    // The day's route, busiest first. Routific locks a published route once the driver app has
    // opened it, and a locked route takes no new stops; then try the next route of the day.
    let route: RoutificRouteSummary | null = null;
    let res: Awaited<ReturnType<typeof scheduleOrders>> | null = null;
    let tried = 0;
    for (const r of await openRoutes(date)) {
      tried++;
      try {
        res = await schedule(unscheduled, r.uuid);
        route = r;
        break;
      } catch (e) {
        if (!locked(e)) throw e;
      }
    }

    // Every route of the day is locked: make a new one and move ALL of the day's unfinished
    // stops onto it (not just the new ones), so the driver still has one route for the day.
    let moved: RouteRow[] = [];
    if (!route) {
      route = await newDayRoute(date, notes, tried > 0);
      const dayRows = (must(
        await db()
          .from("res_routific_orders")
          .select("id, order_uuid, routific_order_number, routific_status")
          .eq("delivery_date", date)
          .is("deleted_at", null),
      ) as RouteRow[]).filter((r) => r.order_uuid && !DONE.includes(r.routific_status ?? ""));
      const others: RouteRow[] = [];
      for (const r of dayRows) {
        if (unscheduled.some((u) => u.id === r.id)) continue;
        const o = await getOrder(r.order_uuid!).catch(() => null);
        if (o?.isScheduled && !DONE.includes(o.status)) others.push(r);
      }
      try {
        res = await schedule([...unscheduled, ...others], route.uuid);
        moved = others;
      } catch (e) {
        if (!locked(e)) throw e;
        // Routific won't take stops off the locked route: at least put the new ones here.
        res = await schedule(unscheduled, route.uuid);
        if (others.length) {
          await problem(
            `The ${formatLong(date)} route is locked in Routific, so ${others.map((r) => r.routific_order_number).join(", ")} stayed on it and ${nums} went on "${route.name}". The driver has two routes today.`,
            [],
          );
        }
      }
      if (tried) notes.push(`The ${formatLong(date)} route was locked, so the day's stops are now on "${route.name}".`);
    }
    if (!res) throw new Error("no schedule result");
    if (res.status !== "finished") {
      await problem(`Routific couldn't put ${nums} on the route (${res.status}${res.error ? `: ${res.error}` : ""}).`, unscheduled);
      return notes;
    }
    const onRoute = new Set((res.actionSummary?.scheduledOrders ?? []).map((o) => o.uuid));
    for (const r of unscheduled) {
      if (onRoute.has(r.order_uuid!)) {
        await db()
          .from("res_routific_orders")
          .update({ routific_status: "scheduled", route_uuid: route.uuid, updated_at: new Date().toISOString() })
          .eq("id", r.id);
      }
    }
    for (const r of moved) {
      if (onRoute.has(r.order_uuid!)) {
        await db().from("res_routific_orders").update({ route_uuid: route.uuid, updated_at: new Date().toISOString() }).eq("id", r.id);
      }
    }
    const lostMoved = moved.filter((r) => !onRoute.has(r.order_uuid!));
    if (lostMoved.length) {
      await problem(
        `Routific couldn't move ${lostMoved.map((r) => r.routific_order_number).join(", ")} onto "${route.name}". Check ${lostMoved.length > 1 ? "them" : "it"} in the Routific app.`,
        lostMoved,
      );
    }
    const left = unscheduled.filter((r) => !onRoute.has(r.order_uuid!));
    if (onRoute.size) notes.push(`Put ${onRoute.size} on "${route.name}".`);
    if (left.length) {
      await problem(
        `Routific left ${left.map((r) => r.routific_order_number).join(", ")} off the ${formatLong(date)} route (usually the time window doesn't fit). Place ${left.length > 1 ? "them" : "it"} by hand in the Routific app.`,
        left,
      );
    }
    if (!onRoute.size) return notes;
    await driveLoop(date, route, notes, alert);
    try {
      const pub = await publishRoutes(date);
      const bad = (pub.actionSummary?.routes ?? []).filter((r) => r.actionStatus !== "finished" && r.actionStatus !== "skipped");
      if (pub.status === "finished") notes.push("Route published to the driver app.");
      else await problem(`Publishing the ${formatLong(date)} route ${pub.status}${pub.error ? `: ${pub.error}` : ""}${bad.length ? ` (${bad.map((r) => r.error ?? r.actionStatus).join("; ")})` : ""}.`, []);
    } catch (e) {
      // 400 PUBLISH_FAILED: nothing changed since the last publish.
      if (e instanceof RoutificError && e.status === 400 && e.body.includes("PUBLISH_FAILED")) notes.push("Route was already published.");
      else throw e;
    }
  } catch (e) {
    await problem(`Routing the ${formatLong(date)} stops in Routific failed: ${msg(e)}`, live);
  }
  return notes;
}

// Puts the route's stops in Adil's loop (loop-order.ts) in place of Routific's own order. It runs
// whenever stops were added, before publishing, so an order changed by hand in Routific stays until
// then. A route the driver has started is left alone. If this fails the route still goes out, in
// Routific's order, and Adil gets an email.
async function driveLoop(date: string, route: RoutificRouteSummary, notes: string[], alert: boolean) {
  const problem = async (text: string) => {
    notes.push(`! ${text}`);
    if (alert) await alertUnrouted(date, text, [], `Routific: check the ${formatLong(date)} stop order`);
  };
  try {
    const stops = (await getTimeline(route.uuid)).filter((i) => i.orders?.length);
    const orders = stops.flatMap((i) => i.orders!);
    if (orders.length < 2) return;
    if (stops.some((i) => i.actualArrivalTime) || orders.some((o) => DONE.includes(o.status))) {
      notes.push(`"${route.name}" is already being driven, so its stop order was left as it is.`);
      return;
    }
    const places = await Promise.all(
      orders.map(async ({ uuid }) => {
        const { latitude, longitude } = (await getOrder(uuid)).locations[0] ?? {};
        if (latitude == null || longitude == null) throw new Error(`order ${uuid} has no map location`);
        return { uuid, latitude, longitude };
      }),
    );
    const { loop, sundayLoop } = residential.routific.route;
    const sunday = weekdayIndex(date) === 0;
    const wanted = loopOrder(places, sunday ? sundayLoop : loop).map((p) => p.uuid);
    if (wanted.every((uuid, i) => uuid === orders[i].uuid)) return;
    const res = await sequenceRoute(route.uuid, wanted);
    if (res.status !== "finished") throw new Error(res.error ?? `re-ordering is ${res.status}`);
    notes.push(`Stops put in loop order (${sunday ? "Sunday: Oceanside, Vista, Escondido, San Diego and back" : "south from Solana Beach, back up inland"}).`);
    const late = res.actionSummary?.lateOrdersCount ?? 0;
    if (late) notes.push(`In loop order, Routific expects ${late} ${late === 1 ? "stop" : "stops"} after the time window.`);
  } catch (e) {
    await problem(`"${route.name}" went out in Routific's own stop order, because putting it in loop order failed: ${msg(e)}`);
  }
}

// The day's routes that aren't finished, busiest first.
async function openRoutes(date: string) {
  return (await listRoutes(date)).filter((r) => r.status !== "completed").sort((a, b) => (b.ordersCount ?? 0) - (a.ordersCount ?? 0));
}

// A new route for the day with Adil as driver, starting and ending at the depot. `replacing`:
// the day's route was locked, so this one takes its place.
async function newDayRoute(date: string, notes: string[], replacing = false) {
  const cfg = residential.routific.route;
  const route = await createRoute({
    name: `Valet ${formatLong(date)}${replacing ? " (updated)" : ""}`,
    date,
    startTime: cfg.startTime,
    endTime: cfg.endTime,
    startLocation: cfg.depot,
    endLocation: cfg.depot,
  });
  notes.push(`Made the ${formatLong(date)} route ("${route.name}").`);
  const driver = (await listDrivers()).find((d) => d.name.trim().toLowerCase() === cfg.driverName.toLowerCase());
  if (driver) await assignDriver(route.uuid, driver.uuid);
  else notes.push(`! No driver named "${cfg.driverName}" in Routific; assign one to "${route.name}" in the app.`);
  return route;
}

// Emails Adil once per stop when the sync can't put it on the day's route.
async function alertUnrouted(date: string, text: string, stops: RouteRow[], subject = `Routific: stop not on the ${formatLong(date)} route`) {
  try {
    const key = `routific_unrouted:${date}`;
    const prev = await db().from("res_app_state").select("value").eq("key", key).maybeSingle();
    const sent = new Set(((prev.data?.value as { orders?: string[] } | null)?.orders ?? []) as string[]);
    const ids = stops.map((s) => s.routific_order_number ?? s.id);
    const fresh = ids.filter((i) => !sent.has(i));
    if (stops.length && !fresh.length) return;
    if (!stops.length && sent.has(`msg:${text}`)) return;
    await sendEmail(residential.notifyEmail, subject, `${text}\n\nDispatch: https://yourdoorstepdisposal.com/admin/residential/routific`);
    const keep = [...sent, ...ids, ...(stops.length ? [] : [`msg:${text}`])];
    await db().from("res_app_state").upsert({ key, value: { orders: keep }, updated_at: new Date().toISOString() });
  } catch (e) {
    console.error("[routific] could not send unrouted alert", e);
  }
}

// Removes orders from Routific (and marks them removed here). Completed ones can't be removed.
export async function removeOrders(rowIds: string[]) {
  const rows = must(
    await db().from("res_routific_orders").select("id, order_uuid, routific_status, customer_order_number").in("id", rowIds).is("deleted_at", null),
  ) as { id: string; order_uuid: string | null; routific_status: string | null; customer_order_number: string }[];
  const errors: string[] = [];
  for (const r of rows) {
    if (DONE.includes(r.routific_status ?? "")) {
      errors.push(`${r.customer_order_number}: already ${r.routific_status}, Routific won't remove it`);
      continue;
    }
    try {
      if (r.order_uuid) await deleteOrder(r.order_uuid);
      await db().from("res_routific_orders").update({ deleted_at: new Date().toISOString(), last_error: null, updated_at: new Date().toISOString() }).eq("id", r.id);
    } catch (e) {
      errors.push(`${r.customer_order_number}: ${msg(e)}`);
    }
  }
  return errors;
}

export type OneOffKind = "extra" | "rollin" | "rollout";

const ONE_OFF_LABEL: Record<OneOffKind, string> = {
  extra: "EXTRA TRASH PICKUP. Haul away the bagged trash and photo it.",
  rollin: "ROLL IN: bring the cans back from the curb to their spot.",
  rollout: "EXTRA ROLL OUT: put the cans out at the curb.",
};

// A one-off stop for a client's property on any day: an extra trash pickup, a roll-in, or an
// extra roll-out. One for today goes straight onto today's published route (later days are routed by that
// day's sync); `problem` says so if that didn't work. An extra roll-out is stored like a regular roll-out for the next day's pickup.
export async function addOneOff(o: { addressId: string; date: string; kind: OneOffKind; start: string; end: string; notes: string | null }): Promise<{ num: string; problem: string | null }> {
  if (!routificConfigured()) throw new Error("Routific isn't set up.");
  if (o.date < todaySD()) throw new Error("That date has passed.");
  const a = must(
    await db().from("res_addresses").select("*, customer:res_customers(name)").eq("id", o.addressId).single(),
  ) as AddressRow & { customer: { name: string } };
  const gateCode = decryptGateCode(a.gate_code_encrypted);
  const unit = a.street.match(/\(([^)]*)\)/)?.[1];
  const street = a.street.replace(/\s*\([^)]*\)\s*/g, " ").trim();
  const { stopSeconds } = residential.routific;
  // Stored under the pickup it belongs to, so the sync sees a roll-in added by hand and doesn't add another.
  const pickupDate = o.kind === "rollout" ? addDays(o.date, 1) : o.kind === "rollin" ? pickupOfRollIn(o.date) : o.date;
  const order: RoutificOrderInput = {
    name: a.customer.name,
    locations: [{ address: `${street}, ${a.city}, CA ${a.zip}` }],
    duration: o.kind === "extra" ? 600 : stopSeconds.base + stopSeconds.perBin * a.bins,
    instructions: [
      ONE_OFF_LABEL[o.kind],
      unit ? `Which one: ${unit}` : null,
      o.notes ? `Notes: ${o.notes}` : null,
      gateCode ? `Gate code: ${gateCode}` : null,
      a.access_flags.length ? `Access: ${a.access_flags.map(accessFlagLabel).join(", ")}` : null,
      a.access_notes ? `Property notes: ${a.access_notes}` : null,
    ]
      .filter(Boolean)
      .join("\n"),
    timeWindows: [{ startTime: o.start, endTime: o.end }],
    customerOrderNumber: o.kind === "rollout" ? `${a.id}:${pickupDate}` : `${a.id}:${pickupDate}:${o.kind}`,
    deliveryDate: o.date,
  };

  const ins = await db()
    .from("res_routific_orders")
    .insert({ address_id: a.id, kind: o.kind, notes: o.notes, manual: true, pickup_date: pickupDate, delivery_date: o.date, customer_order_number: order.customerOrderNumber })
    .select("id")
    .single();
  if (ins.error) {
    throw new Error(ins.error.code === "23505" ? "That property already has this kind of stop in Routific for that day." : ins.error.message);
  }
  const rowId = (ins.data as { id: string }).id;
  let num: string;
  try {
    const [created] = await createOrders([order]);
    await db()
      .from("res_routific_orders")
      .update({ order_uuid: created.uuid, routific_order_number: created.routificOrderNumber, routific_status: created.status, payload_hash: hashOf(order), updated_at: new Date().toISOString() })
      .eq("id", rowId);
    num = created.routificOrderNumber;
  } catch (e) {
    await db().from("res_routific_orders").delete().eq("id", rowId);
    throw e;
  }
  if (o.date !== todaySD()) return { num, problem: null };
  // The order exists now, so a routing failure is reported, never thrown (a retry would add it twice).
  const problems = await routeAndPublish(o.date, null)
    .then((notes) => notes.filter((n) => n.startsWith("!")).map((n) => n.slice(2)))
    .catch((e) => [`${num} isn't on today's route yet: ${msg(e)}. Place it by hand in the Routific app.`]);
  return { num, problem: problems.join(" ") || null };
}
