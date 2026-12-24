import { residential } from "@/config/residential";
import { db, must, type AddressRow, type ShiftRow } from "./db";
import { sendEmail } from "./email";
import { collectorFor, collectorForZip, shiftsFor, type HolidayShift } from "./holidays";
import { addDays, effectivePickup, todaySD, weekStart } from "./schedule";

// Checks every customer address against its hauler's holidays: who the hauler is, and which
// pickups move through the end of next year. It reads the addresses fresh each time, so a new one
// is covered however it was added. Routes apply the same shifts (routes.ts); this shows them and
// flags the addresses we can't work out.

export type HolidayMove = { name: string; from: string; to: string };
export type AddressCheck = {
  id: string;
  street: string;
  city: string;
  zip: string;
  trashDay: string;
  status: string;
  customer: string;
  hauler: { name: string; url: string } | null;
  problem: string | null;
  moves: HolidayMove[];
};

type Place = Pick<AddressRow, "city" | "zip" | "trash_day">;

// Pickups from `from` to `to` that land on a different day than usual.
export function holidayMoves(a: Place, manual: ShiftRow[], from: string, to: string): HolidayMove[] {
  const moves: HolidayMove[] = [];
  for (let week = weekStart(from); week <= to; week = addDays(week, 7)) {
    const shifts = shiftsFor(a.city, a.zip, manual, Number(week.slice(0, 4))) as (ShiftRow | HolidayShift)[];
    const usual = effectivePickup(a.trash_day, a.zip, week, []);
    const actual = effectivePickup(a.trash_day, a.zip, week, shifts);
    if (actual === usual || usual < from || usual > to) continue;
    const cause = shifts.find((s) => weekStart(s.date) === week && s.date <= usual);
    moves.push({ name: (cause && ("name" in cause ? cause.name : cause.note)) || "Shift", from: usual, to: actual });
  }
  return moves;
}

export function haulerProblem(a: Place): string | null {
  const byCity = collectorFor(a.city);
  if (!byCity) return `We don't know the hauler for ${a.city}, so no holidays are applied. Find out who collects there and add it to the guide.`;
  const byZip = collectorForZip(a.zip);
  if (byZip && byZip.name !== byCity.name) return `ZIP ${a.zip} is usually ${byZip.name}, but ${a.city} is ${byCity.name}. Check the city or the hauler.`;
  return null;
}

type Row = AddressRow & { customer: { name: string } | null };

const liveAddresses = async () =>
  must(await db().from("res_addresses").select("*, customer:res_customers(name)").neq("status", "cancelled").order("city").order("street")) as unknown as Row[];

export async function checkAddresses(): Promise<AddressCheck[]> {
  const today = todaySD();
  const end = `${Number(today.slice(0, 4)) + 1}-12-31`;
  const [rows, manual, subs] = await Promise.all([
    liveAddresses(),
    db().from("res_service_shifts").select("*").gte("date", addDays(today, -7)).then(must) as Promise<ShiftRow[]>,
    db().from("res_subscriptions").select("address_id, start_date").then(must) as Promise<{ address_id: string; start_date: string | null }[]>,
  ]);
  return rows.map((a) => {
    const hauler = collectorFor(a.city);
    const start = subs.find((s) => s.address_id === a.id)?.start_date;
    return {
      id: a.id,
      street: a.street,
      city: a.city,
      zip: a.zip,
      trashDay: a.trash_day,
      status: a.status,
      customer: a.customer?.name ?? "",
      hauler: hauler && { name: hauler.name, url: hauler.lookupUrl },
      problem: haulerProblem(a),
      moves: holidayMoves(a, manual, start && start > today ? start : today, end),
    };
  });
}

// Just the addresses that need a person to look, for the notice on the Routes tab and the email.
export const addressesToCheck = async () =>
  (await liveAddresses()).flatMap((a) => {
    const problem = haulerProblem(a);
    return problem ? [{ id: a.id, street: a.street, city: a.city, problem }] : [];
  });

// Emails Adil once per address when its hauler is unknown or doesn't match its ZIP. Runs with the
// Routific schedule, which comes before a new address's first roll-out.
export async function alertMissingHaulers() {
  const key = "hauler_check_alerted";
  const flagged = await addressesToCheck();
  const prev = must(await db().from("res_app_state").select("value").eq("key", key).maybeSingle()) as { value: { ids?: string[] } } | null;
  const sent = new Set(prev?.value.ids ?? []);
  const fresh = flagged.filter((a) => !sent.has(a.id));
  if (fresh.length) {
    await sendEmail(
      residential.notifyEmail,
      `Hauler to check: ${fresh.length} ${fresh.length === 1 ? "address" : "addresses"}`,
      `${fresh.map((a) => `${a.street}, ${a.city}\n${a.problem}`).join("\n\n")}\n\nHoliday shifts: https://yourdoorstepdisposal.com/admin/residential/shifts`,
    );
  }
  // Keep only what's still flagged, so an address that breaks again is reported again.
  const ids = flagged.map((a) => a.id);
  if (fresh.length || ids.length !== sent.size) {
    must(await db().from("res_app_state").upsert({ key, value: { ids }, updated_at: new Date().toISOString() }));
  }
}
