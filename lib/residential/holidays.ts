import { holidayDate } from "@/components/residential/holidayDates";
import { holidayNames, sixHolidays, trashCollectors, type Holiday, type TrashCollector } from "@/components/residential/trashDay";
import { findTrashDay } from "@/components/residential/trashDayLookup";
import { addDays, firstServiceDate, todaySD, type Shift } from "./schedule";
import { db, must } from "./db";

// Holiday weeks worked out from the trash-day guide (components/residential/trashDay.ts), so
// every city follows its own hauler: City of San Diego, EDCO, Republic, WM. A holiday on a
// weekday moves that day's pickup and the rest of the week one day later; weekend holidays
// don't move pickup (the rule WM and Republic state, and how the guide reads for the others).
// res_service_shifts stays for one-off changes; one on a holiday's own date replaces that holiday.

const slug = (city: string) => city.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Haulers for customer cities the public guide leaves open because several companies work there.
// Not in trashDay.ts, or the public city page would name one hauler for everybody.
const customerHaulers: Record<string, TrashCollector> = {
  // WM serves our customer at 6269 Las Colinas (Adil, 2026-12-24). EDCO works here too, so check
  // new addresses. Holidays: WM's San Diego County page, linked below (checked 2026-12-24).
  "rancho-santa-fe": {
    name: "Waste Management",
    who: "Rancho Santa Fe is served by more than one hauler. WM collects at the homes we service there.",
    lookupUrl: "https://www.wm.com/us/en/location/ca/san-diego-county/trash-pickup-san-diego-county-ca",
    lookupLabel: "WM San Diego County trash pickup page",
    holidaysObserved: sixHolidays,
    rules: {
      holidays:
        "WM observes New Year's Day, Memorial Day, Independence Day, Labor Day, Thanksgiving and Christmas. If your service day falls on or after one of these holidays, pickup is one day later that week.",
    },
  },
};

// What the public trash-day finder knows about a place or ZIP, as a hauler: covers San Diego
// neighborhoods ("Clairemont") and cities without a page (Chula Vista, National City, Santee).
function guideHauler(place: string): TrashCollector | null {
  const match = findTrashDay(place);
  if (!match) return null;
  if (match.kind === "page") return trashCollectors[match.slug] ?? null;
  if (match.kind === "pages" || match.area.name === "San Diego") return trashCollectors["san-diego"];
  const { hauler, url, linkLabel, holidaysObserved } = match.area;
  if (!holidaysObserved) return null; // unincorporated county: the hauler depends on the address
  return { name: hauler, who: "", lookupUrl: url, lookupLabel: linkLabel, holidaysObserved, rules: {} };
}

// The hauler for an address's city, or null when we don't know it yet.
export function collectorFor(city: string): TrashCollector | null {
  return trashCollectors[slug(city)] ?? customerHaulers[slug(city)] ?? guideHauler(city);
}

// The hauler the guide gives for a ZIP, to catch a city typed wrong. Null when it can't say.
export const collectorForZip = (zip: string) => guideHauler(zip);

export type HolidayShift = Shift & { holiday: Holiday; name: string };

const cache = new Map<string, HolidayShift[]>();

// Every weekday holiday the city's hauler observes, last year through next year.
export function cityHolidayShifts(city: string, year = new Date().getUTCFullYear()): HolidayShift[] {
  const key = `${slug(city)}:${year}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = collectorFor(city);
  const out: HolidayShift[] = [];
  if (c) {
    for (const y of [year - 1, year, year + 1]) {
      for (const h of c.holidaysObserved) {
        const d = holidayDate(h, y);
        const dow = d.getUTCDay();
        if (dow === 0 || dow === 6) continue;
        out.push({ date: d.toISOString().slice(0, 10), zips: [], shift_days: 1, holiday: h, name: holidayNames[h] });
      }
    }
  }
  cache.set(key, out);
  return out;
}

// Every shift for one address: the manual ones plus its city's holidays. A manual shift on the same
// date as a holiday replaces it, so a holiday entered by hand never moves a pickup twice.
export function shiftsFor(city: string, zip: string, manual: Shift[], year: number): Shift[] {
  const mine = manual.filter((m) => m.zips.length === 0 || m.zips.includes(zip));
  return [...mine, ...cityHolidayShifts(city, year).filter((h) => !mine.some((m) => m.date === h.date))];
}

// An address's first pickup at least `leadDays` from now, moved for holidays and one-off shifts the same
// way the routes and the portal move it.
export async function firstServiceFor(a: { trashDay: string; city: string; zip: string }, leadDays: number) {
  const today = todaySD();
  const manual = must(
    await db().from("res_service_shifts").select("date, zips, shift_days").gte("date", addDays(today, -7)).lte("date", addDays(today, leadDays + 28)),
  ) as Shift[];
  return firstServiceDate(a.trashDay, leadDays, a.zip, (year) => shiftsFor(a.city, a.zip, manual, year), today);
}

// The holiday that moves a pickup, if any: the latest observed weekday holiday in the same
// Sunday-to-Saturday week, on or before the nominal pickup day.
export function holidayMoving(city: string, nominalPickup: string, weekStartDate: string): HolidayShift | null {
  const year = Number(nominalPickup.slice(0, 4));
  return (
    cityHolidayShifts(city, year)
      .filter((s) => s.date >= weekStartDate && s.date <= nominalPickup)
      .sort((a, b) => b.date.localeCompare(a.date))[0] ?? null
  );
}
