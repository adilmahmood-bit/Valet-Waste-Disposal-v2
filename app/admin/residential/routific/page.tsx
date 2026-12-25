import Link from "next/link";
import { residential } from "@/config/residential";
import { requireAdmin } from "@/lib/residential/admin-auth";
import { db, must } from "@/lib/residential/db";
import { collectorFor } from "@/lib/residential/holidays";
import { routificConfigured } from "@/lib/residential/routific";
import { recentOrders, syncRoutific, type SyncResult } from "@/lib/residential/routific-sync";
import { buildRoute, type Stop } from "@/lib/residential/routes";
import { addDays, formatLong, todaySD } from "@/lib/residential/schedule";
import { addOneOffStop, pushSelectedStops, removeSelectedOrders, runRoutificSync } from "../actions";
import { btn, btnGhost, card, field, SetupNotice } from "../ui";

export const dynamic = "force-dynamic";

const when = (iso: string) => new Date(iso).toLocaleString("en-US", { timeZone: "America/Los_Angeles", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", minute: "2-digit" });

const KIND: Record<string, string> = { rollout: "Roll-out", rollin: "Roll-in", extra: "Extra pickup" };
const KIND_STYLE: Record<string, string> = {
  rollin: "bg-sky-100 text-sky-900",
  rollout: "bg-teal-100 text-teal-900",
  extra: "bg-violet-100 text-violet-900",
};
const DONE = ["delivered", "missed"];

// Plain words for where a stop stands in Routific.
const STATUS: Record<string, { text: string; style: string }> = {
  not_scheduled: { text: "Sent, not on a route", style: "text-amber-800" },
  scheduled: { text: "On the route", style: "text-emerald-800" },
  delivered: { text: "Done", style: "text-slate-500" },
  missed: { text: "Missed", style: "text-red-700" },
};

// "HH:MM" now in San Diego.
const nowTimeSD = () =>
  new Date().toLocaleTimeString("en-GB", { timeZone: "America/Los_Angeles", hour: "2-digit", minute: "2-digit", hour12: false });

// One line on the day's dispatch list.
type Row = {
  key: string;
  kind: string;
  addressId: string;
  street: string;
  place: string;
  sub: string;
  window: string;
  pickupDate: string | null;
  city: string | null;
  paused: boolean;
  due: boolean;
  order: Order | undefined;
};

type Order = Awaited<ReturnType<typeof recentOrders>>[number];
type Property = { id: string; street: string; city: string; zip: string; status: string; customer: { name: string } };

// Dispatch: pick a day, push that evening's roll-outs to Routific (all or some), remove stops,
// and add one-off stops (extra pickups, roll-ins, extra roll-outs). The daily sync keeps
// regular roll-outs in step on its own; this is for doing it by hand or ahead of time.
export default async function RoutificPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const q = await searchParams;
  const today = todaySD();
  const date = q.date && /^\d{4}-\d{2}-\d{2}$/.test(q.date) ? q.date : today;
  const past = date < today;

  let stops: Stop[], rollins: Stop[], orders: Order[], properties: Property[], preview: SyncResult, last: (SyncResult & { by?: string }) | null;
  try {
    [[stops, rollins], orders, properties, preview, last] = await Promise.all([
      buildRoute(date).then((r) => [r.out, r.back] as [Stop[], Stop[]]),
      recentOrders(),
      db()
        .from("res_addresses")
        .select("id, street, city, zip, status, customer:res_customers(name)")
        .in("status", ["active", "signed_up", "paused"])
        .order("street")
        .then(must) as Promise<Property[]>,
      syncRoutific({ dryRun: true }),
      db().from("res_app_state").select("value").eq("key", "routific_last_sync").maybeSingle().then((r) => (r.data?.value ?? null) as (SyncResult & { by?: string }) | null),
    ]);
  } catch (e) {
    return <SetupNotice error={e} />;
  }

  const dayOrders = orders.filter((o) => o.delivery_date === date && !o.deleted_at);
  const orderFor = (kind: string, addressId: string) =>
    dayOrders.find((o) => o.kind === kind && o.customer_order_number.split(":")[0] === addressId);
  const pending = preview.days.reduce((n, d) => n + d.create.length + d.update.length + d.remove.length, 0);
  const { rollOutWindow, rollInWindow } = residential.routific;
  const ready = routificConfigured() && !past;
  // Today's roll-ins can't be sent once their window has closed.
  const rollinsOpen = date > today || (date === today && nowTimeSD() < rollInWindow.end);

  // The day in the order the driver works it: roll-ins after pickup, then the evening's roll-outs,
  // then anything else in Routific that day (one-off stops, or stops no longer due).
  const fromStop = (st: Stop, kind: "rollin" | "rollout"): Row => ({
    key: `${kind}:${st.address.id}`,
    kind,
    addressId: st.address.id,
    street: st.address.street,
    place: `${st.address.city} ${st.address.zip}`,
    sub: `${st.customer.name} · ${st.address.bins} cans${st.paused ? " · paused" : ""}`,
    window: kind === "rollin" ? `${rollInWindow.start}–${rollInWindow.end}` : `${rollOutWindow.start}–${rollOutWindow.end}`,
    pickupDate: st.pickupDate,
    city: st.address.city,
    paused: st.paused,
    due: true,
    order: orderFor(kind, st.address.id),
  });
  const rows: Row[] = [...rollins.map((st) => fromStop(st, "rollin")), ...stops.map((st) => fromStop(st, "rollout"))];
  const listed = new Set(rows.map((r) => r.order?.id).filter(Boolean));
  for (const o of dayOrders) {
    if (listed.has(o.id)) continue;
    rows.push({
      key: o.id,
      kind: o.kind,
      addressId: o.customer_order_number.split(":")[0],
      street: o.address?.street ?? o.customer_order_number,
      place: o.address?.zip ?? "",
      sub: o.kind === "extra" ? "One-off stop" : "In Routific, not on today's schedule",
      window: "",
      pickupDate: null,
      city: null,
      paused: false,
      due: false,
      order: o,
    });
  }
  const counts = {
    rollin: rows.filter((r) => r.kind === "rollin").length,
    rollout: rows.filter((r) => r.kind === "rollout").length,
    notRouted: rows.filter((r) => r.due && !r.paused && (!r.order || r.order.routific_status === "not_scheduled")).length,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Routific dispatch</h1>
          <p className="text-sm text-slate-600">{formatLong(date)}{past ? " (past, view only)" : ""}</p>
          <p className="text-sm text-slate-500 max-w-2xl">
            Every stop for the day in one list. Push puts the ticked roll-ins and roll-outs on that day&apos;s Routific route and publishes it to the driver.
          </p>
        </div>
        <form className="flex items-center gap-2">
          <Link href={`?date=${addDays(date, -1)}`} className={btnGhost} aria-label="Previous day">←</Link>
          <input type="date" name="date" defaultValue={date} className={field} aria-label="Day" />
          <button className={btnGhost}>Go</button>
          <Link href={`?date=${addDays(date, 1)}`} className={btnGhost} aria-label="Next day">→</Link>
          {date !== today && <Link href="?" className="text-sm underline">Today</Link>}
        </form>
      </div>

      {!routificConfigured() && <p className="rounded-xl bg-amber-100 text-amber-950 px-4 py-3 text-sm">ROUTIFIC_API_TOKEN or ROUTIFIC_WORKSPACE_UUID isn&apos;t set, so nothing can be sent.</p>}
      {q.msg && <p className="rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-3 text-sm" role="status">{q.msg}</p>}
      {q.err && <p className="rounded-xl bg-red-50 border border-red-200 text-red-900 px-4 py-3 text-sm" role="alert">{q.err}</p>}

      {/* The day's stops: roll-ins and roll-outs together */}
      <section className={`${card} p-4`}>
        <h2 className="text-lg font-semibold">
          Stops for {formatLong(date)} ({counts.rollin} roll-in{counts.rollin === 1 ? "" : "s"}, {counts.rollout} roll-out{counts.rollout === 1 ? "" : "s"})
        </h2>
        <p className="text-sm text-slate-600">
          Roll-ins bring cans back after that day&apos;s pickup, or on Sunday after a Saturday pickup ({rollInWindow.start}–{rollInWindow.end}). Roll-outs put cans out that evening ({rollOutWindow.start}–{rollOutWindow.end}) for the next morning. Holidays and pauses are already applied.
          {counts.notRouted > 0 && <span className="font-semibold text-amber-800"> {counts.notRouted} not on the driver&apos;s route yet.</span>}
        </p>
        {rows.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No stops this day.</p>
        ) : (
          <form className="mt-3">
            <input type="hidden" name="date" value={date} />
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-slate-500">
                  <tr>
                    <th className="p-2 w-8"><span className="sr-only">Pick</span></th>
                    <th className="p-2">Stop</th>
                    <th className="p-2">Property</th>
                    <th className="p-2">Window</th>
                    <th className="p-2">Hauler</th>
                    <th className="p-2">In Routific</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const o = r.order;
                    const done = !!o && DONE.includes(o.routific_status ?? "");
                    const closed = r.kind === "rollin" && !rollinsOpen && !o;
                    const hauler = r.city ? collectorFor(r.city) : null;
                    const status = o ? STATUS[o.routific_status ?? ""] : undefined;
                    return (
                      <tr key={r.key} className={`border-t border-slate-100 ${r.paused || done ? "text-slate-400" : ""}`}>
                        <td className="p-2">
                          <input
                            type="checkbox"
                            name="stop"
                            value={`${r.kind}|${r.addressId}|${o?.id ?? ""}`}
                            defaultChecked={r.due && !r.paused && !closed && (!o || o.routific_status === "not_scheduled")}
                            disabled={r.paused || done || closed || !ready}
                            aria-label={`Pick ${KIND[r.kind] ?? r.kind} at ${r.street}`}
                            className="h-4 w-4"
                          />
                        </td>
                        <td className="p-2 whitespace-nowrap">
                          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${KIND_STYLE[r.kind] ?? "bg-slate-100 text-slate-800"}`}>{KIND[r.kind] ?? r.kind}</span>
                        </td>
                        <td className="p-2">
                          <span className="font-medium">{r.street}</span>{r.place ? `, ${r.place}` : ""}
                          <span className="block text-xs text-slate-500">{r.sub}</span>
                          {o?.notes && <span className="block text-xs text-slate-600">{o.notes}</span>}
                        </td>
                        <td className="p-2 whitespace-nowrap">
                          {r.window || "—"}
                          {r.pickupDate && r.pickupDate !== (r.kind === "rollin" ? date : null) && <span className="block text-xs text-slate-500">Pickup {formatLong(r.pickupDate)}</span>}
                        </td>
                        <td className="p-2">
                          {!r.city ? (
                            "—"
                          ) : hauler ? (
                            <a href={hauler.lookupUrl} target="_blank" rel="noopener noreferrer" className="underline">{hauler.name}</a>
                          ) : (
                            <span className="text-amber-800">Not in trash day guide</span>
                          )}
                        </td>
                        <td className="p-2">
                          {o ? (
                            <>
                              <span className={status?.style ?? ""}>{status?.text ?? o.routific_status?.replace("_", " ") ?? "Sending"}</span>
                              <span className="block text-xs text-slate-500">
                                {o.routific_order_number ?? "sending"}
                                {o.eta && !done ? ` · ETA ${time(o.eta)}` : ""}
                              </span>
                              {o.last_error && <span className="block text-xs text-red-700">{o.last_error}</span>}
                            </>
                          ) : closed ? (
                            <span className="text-slate-500">Window closed</span>
                          ) : (
                            <span className="text-slate-500">Not sent</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button formAction={pushSelectedStops} className={btn} disabled={!ready}>Push ticked stops to Routific</button>
              {!past && <button formAction={removeSelectedOrders} className={btnGhost}>Remove ticked from Routific</button>}
              <span className="text-xs text-slate-500">
                Push sends the ticked roll-ins and roll-outs, puts them on that day&apos;s route and publishes it to the driver. Push before publishing in Routific, since a published route is locked. A removed stop comes back with the next sync unless the day is paused for the property.
              </span>
            </div>
          </form>
        )}
      </section>

      {/* One-off stops */}
      {!past && (
        <section className={`${card} p-4`}>
          <h2 className="text-lg font-semibold">Add a one-off stop</h2>
          <form action={addOneOffStop} className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-sm font-semibold sm:col-span-2 lg:col-span-1">
              Property
              <select name="address_id" required className={`${field} mt-1 w-full`} defaultValue="">
                <option value="" disabled>Choose a property</option>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.street}, {p.city} ({p.customer.name}){p.status !== "active" ? ` [${p.status.replace("_", " ")}]` : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-semibold">
              Type
              <select name="kind" className={`${field} mt-1 w-full`} defaultValue="extra">
                <option value="extra">Extra trash pickup</option>
                <option value="rollin">Roll-in (cans back in)</option>
                <option value="rollout">Extra roll-out (cans out)</option>
              </select>
            </label>
            <label className="text-sm font-semibold">
              Day
              <input type="date" name="date" defaultValue={date} min={today} required className={`${field} mt-1 w-full`} />
            </label>
            <label className="text-sm font-semibold">
              From
              <input type="time" name="start" defaultValue="08:00" required className={`${field} mt-1 w-full`} />
            </label>
            <label className="text-sm font-semibold">
              To
              <input type="time" name="end" defaultValue="18:00" required className={`${field} mt-1 w-full`} />
            </label>
            <label className="text-sm font-semibold sm:col-span-2 lg:col-span-3">
              Notes for the driver
              <input name="notes" placeholder="e.g. 12 bags by the garage, guest checkout" className={`${field} mt-1 w-full`} />
            </label>
            <div><button className={btn} disabled={!routificConfigured()}>Add to Routific</button></div>
          </form>
          <p className="mt-2 text-xs text-slate-500">
            Gate code, access and property notes go on the stop automatically. Completed roll-ins and roll-outs show in the client&apos;s portal with the driver&apos;s photo.
          </p>
        </section>
      )}

      {/* Automatic sync */}
      <section className={`${card} p-4 space-y-2`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Automatic sync</h2>
            <p className="text-sm text-slate-600">
              Runs about 7 AM and 2 PM. It sends new stops to Routific but doesn&apos;t put them on a route; Push does that. {pending ? `${pending} changes waiting.` : "Up to date."}
            </p>
          </div>
          <form action={runRoutificSync}>
            <button className={btnGhost} disabled={!routificConfigured()}>Run it now</button>
          </form>
        </div>
        {last && (
          <p className="text-sm text-slate-600">
            Last run {when(last.ranAt)}{last.by ? ` (${last.by})` : ""}:{" "}
            {last.days.map((d) => `${formatLong(d.rollOutDate)}: ${d.create.length} created, ${d.update.length} updated, ${d.remove.length} removed`).join(" · ")}
            {last.days.flatMap((d) => d.errors).map((e) => (
              <span key={e} className="block text-red-700">{e}</span>
            ))}
            {(last.routing ?? []).map((n) => (
              <span key={n} className={`block ${n.startsWith("!") ? "text-red-700" : ""}`}>{n.replace(/^! /, "")}</span>
            ))}
          </p>
        )}
      </section>
    </div>
  );
}
