import { db, must, type AddressRow, type PauseRow, type ShiftRow, type SubscriptionRow } from "./db";
import { resolvePhotoUrls } from "./photos";
import { holidayMoving, shiftsFor } from "./holidays";
import { addDays, effectivePickup, pickupOfRollIn, rollInDate, todaySD, weekStart } from "./schedule";

// Everything the customer portal (/account) shows, read from Supabase for one customer.
// Read-only: changes still go through Adil (call or text) or the admin tool.

export type PortalVisit = {
  type: "out" | "back";
  date: string;
  status: string; // done, missed, skipped, issue
  note: string | null;
  photoUrl: string | null;
  completedAt: string;
};

// One trash day: the evening the cans went out and the day they came back.
export type PortalService = {
  pickup: string;
  out: PortalVisit | null;
  back: PortalVisit | null;
};

export type UpcomingPickup = {
  pickup: string;
  shifted: boolean; // moved by a holiday
  holidayName: string | null; // e.g. "Thanksgiving", when the city's hauler moved it
  paused: boolean;
  // From Routific once the roll-out is on a published route (Phase 4).
  eta: string | null; // expected roll-out arrival, ISO
  trackingUrl: string | null; // Routific's live tracking page for that stop
  rolledOut: boolean; // Routific says the roll-out is already done
};

export type PortalProperty = {
  address: AddressRow;
  sub: SubscriptionRow | null;
  hasGateCode: boolean;
  upcoming: UpcomingPickup[];
  thisWeek: PortalService | null; // the latest trash day, if it is today or yesterday
  history: PortalService[]; // newest first, earlier than thisWeek
  pauses: PauseRow[]; // current and future
};

// Signed up online and sent to Stripe, but no card saved yet. Properties Adil bills by hand were never
// sent to that page, so they don't count.
export const signupUnfinished = (address: Pick<AddressRow, "status">, sub: SubscriptionRow | null) =>
  address.status === "signed_up" && sub?.status === "pending_billing" && !!sub.stripe_checkout_session_id;

const HISTORY_DAYS = 70;
const UPCOMING = 4;

export async function loadPortal(customerId: string): Promise<PortalProperty[]> {
  const addresses = must(
    await db().from("res_addresses").select("*").eq("customer_id", customerId).order("created_at"),
  ) as AddressRow[];
  if (!addresses.length) return [];
  const ids = addresses.map((a) => a.id);
  const today = todaySD();

  const [subs, pauses, shifts, visits, orders] = await Promise.all([
    db().from("res_subscriptions").select("*").in("address_id", ids).order("created_at", { ascending: false }).then(must),
    db().from("res_pauses").select("*").in("address_id", ids).gte("end_date", today).order("start_date").then(must),
    db().from("res_service_shifts").select("*").gte("date", addDays(today, -HISTORY_DAYS - 7)).lte("date", addDays(today, 7 * (UPCOMING + 10))).then(must),
    db()
      .from("res_visits")
      .select("address_id, date, type, status, note, photo_url, completed_at")
      .in("address_id", ids)
      .gte("date", addDays(today, -HISTORY_DAYS))
      .order("date", { ascending: false })
      .then(must),
    db()
      .from("res_routific_orders")
      .select("address_id, pickup_date, routific_status, eta, tracking_url")
      // The evening roll-out's arrival and status (the roll-in on pickup day shares its pickup date).
      .eq("kind", "rollout")
      .in("address_id", ids)
      .gte("pickup_date", today)
      .is("deleted_at", null)
      .then(must),
  ]);
  type OrderInfo = { address_id: string; pickup_date: string; routific_status: string | null; eta: string | null; tracking_url: string | null };
  const orderFor = (addressId: string, pickup: string) =>
    (orders as OrderInfo[]).find((o) => o.address_id === addressId && o.pickup_date === pickup);

  // Stored photos are private; swap in signed links that last an hour.
  const photoLinks = await resolvePhotoUrls((visits as { photo_url: string | null }[]).map((v) => v.photo_url));

  // An unfinished sign-up stops counting once they signed up again after it (as in unfinished.ts), so a
  // customer who went back and finished doesn't see the first try.
  const tried = subs as (SubscriptionRow & { created_at: string })[];
  const replaced = (address: AddressRow) => {
    const sub = tried.find((s) => s.address_id === address.id);
    return !!sub && signupUnfinished(address, sub) &&
      tried.some((s) => s.stripe_checkout_session_id && s.stripe_checkout_session_id !== sub.stripe_checkout_session_id && s.created_at > sub.created_at);
  };

  return addresses.filter((a) => !replaced(a)).map((address) => {
    const sub = (subs as SubscriptionRow[]).find((s) => s.address_id === address.id) ?? null;
    const myPauses = (pauses as PauseRow[]).filter((p) => p.address_id === address.id);
    const isPaused = (d: string) => myPauses.some((p) => p.start_date <= d && p.end_date >= d);

    // Next pickups from today on, after holiday shifts, inside the plan's dates.
    const upcoming: UpcomingPickup[] = [];
    // A signed-up property only has pickups once its card is saved, it's approved and its start date is set.
    const active = address.status === "active" || address.status === "paused" || (address.status === "signed_up" && !!sub?.start_date && !signupUnfinished(address, sub) && !["awaiting_approval", "approving"].includes(sub.status));
    if (active) {
      for (let w = 0; upcoming.length < UPCOMING && w < UPCOMING + 10; w++) {
        const week = addDays(weekStart(today), 7 * w);
        const pickup = effectivePickup(address.trash_day, address.zip, week, shiftsFor(address.city, address.zip, shifts as ShiftRow[], Number(week.slice(0, 4))));
        const nominal = effectivePickup(address.trash_day, address.zip, week, []);
        if (pickup < today) continue;
        // Today's cans are already back in: the next pickup is the following one.
        if (pickup === today && visits.some((v) => v.address_id === address.id && v.type === "back" && v.date === today && v.status === "done")) continue;
        // Cans were empty, so they stayed in place: nothing more happens for this pickup.
        if (visits.some((v) => v.address_id === address.id && v.type === "out" && v.status === "cans_empty" && v.date === addDays(pickup, -1))) continue;
        if (sub?.start_date && pickup < sub.start_date) continue;
        if (sub?.plan === "one_time" && sub.start_date && pickup !== sub.start_date) continue;
        const o = orderFor(address.id, pickup);
        upcoming.push({
          pickup,
          shifted: pickup !== nominal,
          holidayName: pickup !== nominal ? holidayMoving(address.city, nominal, week)?.name ?? null : null,
          paused: address.status === "paused" || isPaused(pickup),
          eta: o?.routific_status === "scheduled" ? o.eta : null,
          trackingUrl: o?.routific_status === "scheduled" ? o.tracking_url : null,
          rolledOut: o?.routific_status === "delivered",
        });
      }
    }

    // Visits grouped by trash day: an "out" visit on date D is for the pickup on D + 1.
    const byPickup = new Map<string, PortalService>();
    for (const v of visits as (PortalVisit & { address_id: string; photo_url: string | null; completed_at: string })[]) {
      if (v.address_id !== address.id) continue;
      const pickup = v.type === "out" ? addDays(v.date, 1) : pickupOfRollIn(v.date);
      const entry = byPickup.get(pickup) ?? { pickup, out: null, back: null };
      entry[v.type] = { type: v.type, date: v.date, status: v.status, note: v.note, photoUrl: v.photo_url ? photoLinks.get(v.photo_url) ?? null : null, completedAt: v.completed_at };
      byPickup.set(pickup, entry);
    }
    const services = [...byPickup.values()].sort((a, b) => b.pickup.localeCompare(a.pickup));
    const latest = services[0];
    const current = latest && rollInDate(latest.pickup) >= addDays(today, -1) ? latest : null;

    return {
      address,
      sub,
      hasGateCode: !!address.gate_code_encrypted,
      upcoming,
      thisWeek: current,
      history: current ? services.slice(1) : services,
      pauses: myPauses,
    };
  });
}

// "6:42 PM" in San Diego time.
export const timeSD = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", minute: "2-digit" });

// The San Diego calendar date (YYYY-MM-DD) of an ISO time.
export const dateSD = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });

// "Tue, Nov 18" for a YYYY-MM-DD date.
export const shortDate = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" });
