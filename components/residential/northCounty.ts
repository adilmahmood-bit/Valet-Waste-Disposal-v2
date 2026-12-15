import { isServiceZip } from "@/config/residential";
import { cityPages } from "./cities";

// North County San Diego places we serve, coast first, then inland. Used by the North County page
// (/residential/north-county) and the "Do you serve North County San Diego?" answer in faq.ts.
// Every name is also in residential.serviceCities. Places with a city page take their ZIPs from it.
const names = [
  "Oceanside",
  "Carlsbad",
  "Encinitas",
  "Cardiff-by-the-Sea",
  "Solana Beach",
  "Del Mar",
  "Rancho Santa Fe",
  "Carmel Valley",
  "Vista",
  "San Marcos",
  "Escondido",
  "Rancho Bernardo",
  "Poway",
];

// Places without a city page: their ZIPs, and which trashCollectors entry (trashDay.ts) serves them.
const noPage: Record<string, { zips: string[]; collectorKey: string }> = {
  "Rancho Bernardo": { zips: ["92127", "92128"], collectorKey: "san-diego" },
  Poway: { zips: ["92064"], collectorKey: "poway" },
};

export type NorthCountyPlace = { name: string; slug?: string; zips: string[]; collectorKey?: string };

export const northCountyPlaces: NorthCountyPlace[] = names.map((name) => {
  const page = cityPages.find((c) => c.name === name);
  const extra = noPage[name];
  return {
    name,
    slug: page?.slug,
    zips: (page?.zips ?? extra?.zips ?? []).filter(isServiceZip),
    collectorKey: page?.slug ?? extra?.collectorKey,
  };
});

// "Oceanside, Carlsbad, ... and Poway"
export function northCountyNames() {
  const n = northCountyPlaces.map((p) => p.name);
  return `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}`;
}
