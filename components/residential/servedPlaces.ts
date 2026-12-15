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
  if (page) return { name: page.name, slug: page.slug };
  const city = residential.serviceCities.find((c) => norm(c) === q);
  return city ? { name: city } : null;
}

export type PlaceCheck =
  | { kind: "zip"; zip: string; served: boolean }
  | { kind: "city"; match: CityMatch }
  | { kind: "unknown"; text: string }
  | { kind: "invalid" };

export function checkPlace(input: string): PlaceCheck {
  const text = input.trim();
  const zip = text.replace(/\s/g, "");
  if (/^\d{5}$/.test(zip)) return { kind: "zip", zip, served: isServiceZip(zip) };
  if (/^\d+$/.test(zip) || text.length < 2) return { kind: "invalid" };
  const match = findServedPlace(text);
  return match ? { kind: "city", match } : { kind: "unknown", text };
}

// The same answer in one sentence, for AI assistants (components/webmcp and lib/mcp).
export function describePlace(input: string): string {
  const result = checkPlace(input);
  if (result.kind === "invalid") return "Give a 5-digit ZIP code or a city name.";
  if (result.kind === "unknown") return `"${result.text}" is not a place we serve, or it wasn't recognized. Try the 5-digit ZIP code.`;
  if (result.kind === "city") return `Yes, Doorstep Disposal serves ${result.match.name}.`;
  return result.served
    ? `Yes, Doorstep Disposal serves ${result.zip}.`
    : `No, Doorstep Disposal doesn't serve ${result.zip} yet. Visitors can join the waitlist from the ZIP check on yourdoorstepdisposal.com.`;
}
