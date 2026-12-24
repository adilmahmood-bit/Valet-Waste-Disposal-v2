import { isServiceZip, residential } from "@/config/residential";
import { cityPages } from "./cities";

// "Do we serve this place?" for the ZIP check box and the WebMCP tool (components/webmcp).

// "City of Del Mar" / "del mar, ca" / "Del-Mar" -> "del mar"
const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/,?\s*(ca|california)\s*$/, "")
    .replace(/^city of\s+/, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export type CityMatch = { name: string; slug?: string };

// Places we serve: every city page (by name, slug or neighborhood) and every name in serviceCities.
function findServedPlace(raw: string): CityMatch | null {
  const q = norm(raw);
  if (!q) return null;
  // The region as a whole has its own page.
  if (/^north county( san diego)?$/.test(q)) return { name: "North County San Diego", slug: "north-county" };
  const page =
    cityPages.find((c) => norm(c.name) === q || norm(c.slug) === q) ??
    cityPages.find((c) => c.name.split("&").some((part) => norm(part) === q)) ??
    cityPages.find((c) => c.neighborhoods.some((n) => norm(n.replace(/\barea\b/i, "")) === q));
  // A San Diego neighborhood we list by name is a yes, unlike "San Diego" itself.
  const city = residential.serviceCities.find((c) => norm(c) === q);
  if (city && page?.slug === "san-diego") return { name: city };
  if (page) return { name: page.name, slug: page.slug };
  return city ? { name: city } : null;
}

// Places where we serve some ZIP codes and not others, so the name alone can't be a yes.
const PARTLY = ["san-diego", "escondido", "vista", "north-county"];

// The ZIP in what was typed: on its own, with +4, or in "Encinitas 92024" or a full address. A 5-digit
// house number isn't one: a ZIP comes last, or starts with 9 (all of California).
function zipIn(text: string) {
  const bare = text.replace(/\s/g, "");
  if (/^\d{5}(-?\d{4})?$/.test(bare)) return bare.slice(0, 5);
  const last = text.match(/\b(\d{5})(?:-\d{4})?(?:\s*,?\s*(?:usa|united states))?\W*$/i)?.[1];
  return last ?? text.match(/\b9[0-6]\d{3}\b(?!.*\b9[0-6]\d{3}\b)/)?.[0];
}

export type PlaceCheck =
  | { kind: "zip"; zip: string; served: boolean }
  | { kind: "partial"; name: string }
  | { kind: "city"; match: CityMatch }
  | { kind: "unknown"; text: string }
  | { kind: "invalid" };

export function checkPlace(input: string): PlaceCheck {
  const text = input.trim();
  const zip = zipIn(text);
  if (zip) return { kind: "zip", zip, served: isServiceZip(zip) };
  if (/^[\d\s-]+$/.test(text) || text.length < 2) return { kind: "invalid" };
  // "123 Main St, Encinitas, CA": the city is the last part.
  const city = text.replace(/,?\s*(ca|california)\.?\s*$/i, "").split(",").pop() ?? "";
  const match = findServedPlace(text) ?? findServedPlace(city);
  if (match?.slug && PARTLY.includes(match.slug)) return { kind: "partial", name: match.name };
  return match ? { kind: "city", match } : { kind: "unknown", text };
}

// The same answer in one sentence, for AI assistants (components/webmcp and lib/mcp).
export function describePlace(input: string): string {
  const result = checkPlace(input);
  if (result.kind === "invalid") return "Give a 5-digit ZIP code or a city name.";
  if (result.kind === "unknown") return `"${result.text}" is not a place we serve, or it wasn't recognized. Try the 5-digit ZIP code.`;
  if (result.kind === "partial") return `Doorstep Disposal serves parts of ${result.name}, depending on the ZIP code. Give the 5-digit ZIP code to check.`;
  if (result.kind === "city") return `Yes, Doorstep Disposal serves ${result.match.name}.`;
  return result.served
    ? `Yes, Doorstep Disposal serves ${result.zip}.`
    : `No, Doorstep Disposal doesn't serve ${result.zip} yet. Visitors can join the waitlist from the ZIP check on yourdoorstepdisposal.com.`;
}
