import { residential } from "@/config/residential";
import { alertAreas } from "@/components/residential/holidayAlertAreas";
import { holidayDate, isWeekend } from "@/components/residential/holidayDates";
import { holidayNames } from "@/components/residential/trashDay";
import { DOORSTEP } from "@/lib/sites";
import { db, must } from "./db";
import { sendEmail } from "./email";
import { addDays, formatLong, fullDayName, todaySD, weekStart } from "./schedule";

// Trash holiday alerts by email (res_holiday_alerts), sent by the daily cron job. One row per
// email, city and trash day, so one person can have several properties.

export type AlertRow = {
  id: string;
  email: string;
  city: string;
  trash_day: string;
  consent_text: string;
  consented_at: string;
  unsubscribed_at: string | null;
  last_alert: string | null; // the holiday last alerted about, so nobody gets it twice
};
type Property = Pick<AlertRow, "city" | "trash_day">;

// Alerts go out this many days (or fewer) before the pickup that would have moved.
export const LEAD_DAYS = 3;
// Set by Adil 2026-12-22: alerts run on the holiday table through 2027. To keep going, check the
// haulers' 2028 holidays against trashDay.ts, then move this date.
export const ALERTS_THROUGH = "2027-12-31";
export const alertDays = residential.serviceDays as readonly string[];

const areaOf = (slug: string) => alertAreas.find((a) => a.slug === slug);
export const isAlertArea = (slug: string) => !!areaOf(slug);
export const cityName = (slug: string) => areaOf(slug)?.name ?? slug;
export const propertyLabel = (p: Property) => `${cityName(p.city)}, ${fullDayName(p.trash_day)} pickup`;

export type Move = { holiday: string; date: string; from: string; to: string };

// Every pickup of this property's that a holiday moves, from `from` through ALERTS_THROUGH. A holiday
// moves pickups on that day and later that week by one day; earlier days in the week don't change.
// Holidays on a weekend don't move pickup (same rule as lib/residential/holidays.ts).
export function holidayMoves(city: string, trashDay: string, from = todaySD()): Move[] {
  const offset = alertDays.indexOf(trashDay) + 1; // Mon = 1, as in the Sunday-first week
  const years = [];
  for (let y = Number(from.slice(0, 4)); y <= Number(ALERTS_THROUGH.slice(0, 4)); y++) years.push(y);
  return years
    .flatMap((y) => (areaOf(city)?.observed ?? []).map((h) => ({ name: holidayNames[h], day: holidayDate(h, y) })))
    .filter((s) => !isWeekend(s.day))
    .map((s) => ({ holiday: s.name as string, date: s.day.toISOString().slice(0, 10) }))
    .map((s) => ({ ...s, pickup: addDays(weekStart(s.date), offset) }))
    .filter((s) => s.pickup >= s.date && s.pickup >= from && s.pickup <= ALERTS_THROUGH)
    .map((s) => ({ holiday: s.holiday, date: s.date, from: s.pickup, to: addDays(s.pickup, 1) }))
    .sort((a, b) => a.from.localeCompare(b.from));
}

export const alertText = (p: Property, m: Move) =>
  m.date === m.from
    ? `There's no trash pickup in ${cityName(p.city)} on ${m.holiday}. Your ${fullDayName(p.trash_day)} pickup moves to ${formatLong(m.to)}.`
    : `${m.holiday} is ${formatLong(m.date)}, so pickup in ${cityName(p.city)} runs a day late. Your ${fullDayName(p.trash_day)} pickup that week moves to ${formatLong(m.to)}.`;

// "Christmas 2026: Friday, December 25 moves to Saturday, December 26"
export const moveLine = (m: Move) => `${m.holiday} ${m.date.slice(0, 4)}: ${formatLong(m.from)} moves to ${formatLong(m.to)}`;

const footer = (id: string) =>
  `You asked for trash holiday alerts at yourdoorstepdisposal.com.\nUnsubscribe: ${DOORSTEP}/residential/alerts/unsubscribe?id=${id}\n\nDoorstep Disposal, San Diego, California\n${residential.contact.phone}`;

async function email(row: Pick<AlertRow, "id" | "email">, subject: string, body: string) {
  // The log keeps the message without the working unsubscribe link.
  await sendEmail(row.email, subject, `${body}\n\n${footer(row.id)}`, residential.contact.email, body);
}

// Everything on file for one person: each property and the holidays that move it.
export async function sendWelcome(rows: AlertRow[]) {
  if (!rows.length) return;
  const through = ALERTS_THROUGH.slice(0, 4);
  const sections = rows.map((r) => {
    const moves = holidayMoves(r.city, r.trash_day);
    return `${propertyLabel(r)}\n${moves.length ? moves.map(moveLine).join("\n") : `No holiday moves this pickup through ${through}.`}`;
  });
  await email(
    rows[0],
    "Your trash holiday schedule",
    `Here's how holidays change your trash pickup through ${through}:\n\n${sections.join("\n\n")}\n\nOther weeks, pickup days stay the same. We'll email you a few days before each change. Schedules can change, so check with your trash hauler if you're unsure.`,
  );
}

// Everyone due an alert today, one entry per person with all their affected properties.
export async function dueAlerts(today = todaySD()) {
  const rows = must(await db().from("res_holiday_alerts").select("*").is("unsubscribed_at", null).order("created_at")) as AlertRow[];
  const people = new Map<string, { row: AlertRow; move: Move; message: string }[]>();
  for (const row of rows) {
    // From tomorrow: on their usual pickup day itself it's too late to help.
    const move = holidayMoves(row.city, row.trash_day, addDays(today, 1))[0];
    if (!move || move.from > addDays(today, LEAD_DAYS) || row.last_alert === move.date) continue;
    people.set(row.email, [...(people.get(row.email) ?? []), { row, move, message: alertText(row, move) }]);
  }
  return [...people.values()];
}

export async function sendDueAlerts() {
  const due = await dueAlerts();
  for (const items of due) {
    // Saved before sending: if something fails halfway, a person misses one email rather than getting two.
    for (const i of items) must(await db().from("res_holiday_alerts").update({ last_alert: i.move.date }).eq("id", i.row.id));
    await email(items[0].row, `Your trash day moves for ${items[0].move.holiday}`, items.map((i) => i.message).join("\n\n"));
  }
  return { emails: due.length };
}
