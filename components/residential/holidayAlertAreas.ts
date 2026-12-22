import { cityPages } from "./cities";
import { otherAreas, sanDiegoCity } from "./trashDayLookup";
import { trashCollectors, type Holiday } from "./trashDay";

// Places people can pick for trash holiday alerts, each with the holidays its hauler skips. Built
// from the same data as the holiday table on /residential/trash-day. Areas with several haulers
// (Rancho Santa Fe, unincorporated county) are left out because their holidays vary.
export type AlertArea = { slug: string; name: string; observed: Holiday[]; sanDiego: boolean };

const slugOf = (name: string) => name.toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]/g, "").trim().replace(/ +/g, "-");
const sd = trashCollectors["san-diego"];

// City of San Diego neighborhoods without a page of their own. They all follow the City's schedule.
const neighborhoods = [
  "Allied Gardens", "Bankers Hill", "Barrio Logan", "Bay Ho", "Bay Park", "Bird Rock", "Black Mountain Ranch", "Carmel Mountain Ranch",
  "City Heights", "Clairemont", "College Area", "Del Cerro", "Del Mar Heights", "Downtown", "East Village", "Egger Highlands", "Encanto",
  "Golden Hill", "Grant Hill", "Grantville", "Kearny Mesa", "Kensington", "Liberty Station", "Linda Vista", "Little Italy",
  "Logan Heights", "Loma Portal", "Mira Mesa", "Miramar", "Mission Bay", "Mission Hills", "Mission Valley", "Nestor", "Normal Heights",
  "Oak Park", "Old Town", "Otay Mesa", "Pacific Highlands Ranch", "Paradise Hills", "Rancho Bernardo", "Rancho Peñasquitos", "Rolando",
  "Sabre Springs", "San Carlos", "San Ysidro", "Scripps Ranch", "Serra Mesa", "Sherman Heights", "Skyline", "Sorrento Valley", "South Park",
  "Sunset Cliffs", "Talmadge", "Tierrasanta", "Torrey Highlands", "Torrey Pines", "University City", "University Heights", "Valencia Park",
];

const byName = (a: AlertArea, b: AlertArea) => a.name.localeCompare(b.name);

export const alertAreas: AlertArea[] = [
  ...cityPages.flatMap((c) => {
    const col = trashCollectors[c.slug];
    return col ? [{ slug: c.slug, name: c.name, observed: col.holidaysObserved, sanDiego: col.lookupUrl === sd.lookupUrl }] : [];
  }),
  ...neighborhoods.map((name) => ({ slug: slugOf(name), name, observed: sd.holidaysObserved, sanDiego: true })),
  ...otherAreas.flatMap((a) => (a !== sanDiegoCity && a.holidaysObserved ? [{ slug: slugOf(a.name), name: a.name, observed: a.holidaysObserved, sanDiego: false }] : [])),
];

// The form's dropdown, grouped, with a catch-all for any San Diego neighborhood not listed.
export const alertAreaGroups = [
  {
    label: "San Diego neighborhoods",
    areas: [
      ...alertAreas.filter((a) => a.sanDiego && a.slug !== "san-diego").sort(byName).map(({ slug, name }) => ({ slug, name })),
      { slug: "san-diego", name: "Another San Diego neighborhood" },
    ],
  },
  { label: "Other cities", areas: alertAreas.filter((a) => !a.sanDiego).sort(byName).map(({ slug, name }) => ({ slug, name })) },
];
