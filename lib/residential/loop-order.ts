import { residential } from "@/config/residential";

// Puts a day's stops in Adil's driving order (map drawn 2026-12-24): from Solana Beach down the
// coast to the South Bay, then back up inland through La Mesa, Poway, Escondido and San Marcos,
// finishing down the coast to Encinitas. The loop is a line of points in config; each stop goes
// where it sits along that line, so a day with no South Bay stops simply turns back sooner. Sundays
// have their own line (`sundayLoop`), which starts in Oceanside.

export type LatLng = { latitude: number; longitude: number };

const LAT_KM = 110.9;
const LNG_KM = 111.32 * Math.cos((32.95 * Math.PI) / 180);
const xy = (p: LatLng) => [p.longitude * LNG_KM, p.latitude * LAT_KM] as const;

export function km(a: LatLng, b: LatLng) {
  const [ax, ay] = xy(a);
  const [bx, by] = xy(b);
  return Math.hypot(ax - bx, ay - by);
}

// How far along the loop (km from its start) the point nearest to `p` is.
export function loopPosition(p: LatLng, loop: readonly LatLng[]) {
  const [px, py] = xy(p);
  let along = 0;
  let best = { off: Infinity, at: 0 };
  for (let i = 1; i < loop.length; i++) {
    const [ax, ay] = xy(loop[i - 1]);
    const [bx, by] = xy(loop[i]);
    const len = Math.hypot(bx - ax, by - ay);
    const t = len ? Math.min(1, Math.max(0, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / (len * len))) : 0;
    const off = Math.hypot(px - (ax + t * (bx - ax)), py - (ay + t * (by - ay)));
    if (off < best.off) best = { off, at: along + t * len };
    along += len;
  }
  return best.at;
}

// The stops in loop order. Neighbors may swap when that shortens the drive, but never so that the
// route goes back along the loop by more than `loopSlackKm`.
export function loopOrder<T extends LatLng>(stops: readonly T[], loop: readonly LatLng[] = residential.routific.route.loop): T[] {
  const { depot, loopSlackKm } = residential.routific.route;
  const items = stops.map((stop) => ({ stop, at: loopPosition(stop, loop) })).sort((a, b) => a.at - b.at);
  type Item = (typeof items)[number];
  const drive = (list: Item[]) => {
    let total = 0;
    let prev: LatLng = depot;
    for (const i of list) {
      total += km(prev, i.stop);
      prev = i.stop;
    }
    return total + km(prev, depot);
  };
  const keepsLoop = (list: Item[]) => {
    let furthest = -Infinity;
    for (const i of list) {
      if (i.at < furthest - loopSlackKm) return false;
      furthest = Math.max(furthest, i.at);
    }
    return true;
  };

  let route = items;
  let length = drive(route);
  for (let improved = true; improved; ) {
    improved = false;
    for (let i = 0; i < route.length; i++) {
      for (let j = i + 1; j < route.length; j++) {
        // Reverse the stretch i..j, move i to j, or move j to i: whichever helps.
        const mid = route.slice(i, j + 1);
        for (const next of [[...mid].reverse(), [...mid.slice(1), mid[0]], [mid[mid.length - 1], ...mid.slice(0, -1)]]) {
          const candidate = [...route.slice(0, i), ...next, ...route.slice(j + 1)];
          const d = drive(candidate);
          if (d < length - 0.01 && keepsLoop(candidate)) {
            route = candidate;
            length = d;
            improved = true;
          }
        }
      }
    }
  }
  return route.map((i) => i.stop);
}
