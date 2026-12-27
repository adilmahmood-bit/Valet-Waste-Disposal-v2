// Holiday dates for the trash holiday schedule on /residential/trash-day. Computed for guideYear()
// in San Diego time, so the page updates itself each year (the page revalidates daily).
import type { Holiday } from "./trashDay";

export const currentYear = () =>
  Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", year: "numeric" }).format(new Date()));

// The year the trash day guide covers. Christmas is the last holiday in it, so from December 26 the
// guide shows next year's schedule.
export const guideYear = (today = sanDiegoToday()) => {
  const year = today.getUTCFullYear();
  return today > holidayDate("christmas", year) ? year + 1 : year;
};

// The day someone last checked the trash day data (trashDay.ts, trashDayLookup.ts) against the
// cities' and haulers' own pages. Change it whenever you re-check or edit that data.
export const TRASH_DAY_CHECKED = "2026-12-26";

// "Last updated" date for trash day content (ISO): the last check, or January 1 once the year
// rolls over, since the holiday dates on the pages are recalculated for the new year then.
export const trashDayUpdated = () => {
  const jan1 = `${currentYear()}-01-01`;
  return jan1 > TRASH_DAY_CHECKED ? jan1 : TRASH_DAY_CHECKED;
};
// nth weekday (0 = Sunday) of a month; n = -1 for the last one.
function nthWeekday(year: number, month: number, weekday: number, n: number) {
  if (n > 0) {
    const first = new Date(Date.UTC(year, month, 1)).getUTCDay();
    return new Date(Date.UTC(year, month, 1 + ((weekday - first + 7) % 7) + (n - 1) * 7));
  }
  const last = new Date(Date.UTC(year, month + 1, 0));
  return new Date(Date.UTC(year, month, last.getUTCDate() - ((last.getUTCDay() - weekday + 7) % 7)));
}

export function holidayDate(h: Holiday, year: number): Date {
  switch (h) {
    case "newYears": return new Date(Date.UTC(year, 0, 1));
    case "mlk": return nthWeekday(year, 0, 1, 3);
    case "presidents": return nthWeekday(year, 1, 1, 3);
    case "memorial": return nthWeekday(year, 4, 1, -1);
    case "independence": return new Date(Date.UTC(year, 6, 4));
    case "labor": return nthWeekday(year, 8, 1, 1);
    case "veterans": return new Date(Date.UTC(year, 10, 11));
    case "thanksgiving": return nthWeekday(year, 10, 4, 4);
    case "christmas": return new Date(Date.UTC(year, 11, 25));
  }
}

export const formatHolidayDate = (d: Date) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" }).format(d);

export const isWeekend = (d: Date) => d.getUTCDay() === 0 || d.getUTCDay() === 6;

// "Fri, Jan 1", for the holiday table's column headings.
export const shortHolidayDate = (d: Date) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" }).format(d);

// "A, B and C"
export const joinNames = (names: string[]) =>
  names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

const DAY_MS = 86_400_000;
export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY_MS);

// Today in San Diego, as midnight UTC like holidayDate() returns, so the two compare directly.
export function sanDiegoToday(): Date {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", year: "numeric", month: "numeric", day: "numeric" })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value]),
  );
  return new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)));
}

// The holiday delay that matters now where pickup skips the given holidays: a weekday holiday this
// week (its one-day delay runs through Saturday), otherwise the next one. Weekend holidays are left
// out because they don't move pickup. Null only if there's none in the next year.
export function nextHolidayDelay(observed: Holiday[], today = sanDiegoToday()) {
  const saturdayOf = (d: Date) => addDays(d, 6 - d.getUTCDay());
  const year = today.getUTCFullYear();
  const next = [year, year + 1]
    .flatMap((y) => observed.map((holiday) => ({ holiday, date: holidayDate(holiday, y) })))
    .filter(({ date }) => !isWeekend(date) && saturdayOf(date).getTime() >= today.getTime())
    .sort((a, b) => a.date.getTime() - b.date.getTime())[0];
  if (!next) return null;
  const saturday = saturdayOf(next.date);
  return { ...next, saturday, thisWeek: saturday.getTime() === saturdayOf(today).getTime() };
}
