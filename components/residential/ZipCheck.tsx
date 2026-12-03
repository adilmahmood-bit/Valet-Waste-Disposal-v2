"use client";
import { useState } from "react";
import Link from "next/link";
import { isServiceZip, residential } from "@/config/residential";
import { cityPages } from "./cities";
import WaitlistForm from "./WaitlistForm";

// "Do we serve you?" box: takes a 5-digit ZIP code or a city / neighborhood name.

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

type CityMatch = { name: string; slug?: string };

// Places we serve: every city page (by name, slug or neighborhood) and every name in serviceCities.
function findServedPlace(raw: string): CityMatch | null {
  const q = norm(raw);
  if (!q) return null;
  const page =
    cityPages.find((c) => norm(c.name) === q || norm(c.slug) === q) ??
    cityPages.find((c) => c.name.split("&").some((part) => norm(part) === q)) ??
    cityPages.find((c) => c.neighborhoods.some((n) => norm(n.replace(/\barea\b/i, "")) === q));
  if (page) return { name: page.name, slug: page.slug };
  const city = residential.serviceCities.find((c) => norm(c) === q);
  return city ? { name: city } : null;
}

// Suggestions shown as you type.
const suggestions = Array.from(new Set([...cityPages.map((c) => c.name), ...residential.serviceCities])).sort();

export default function ZipCheck({ plan, dark = false }: { plan?: string; dark?: boolean }) {
  const [value, setValue] = useState("");
  // What was checked: a ZIP code, a place we serve, or a place we couldn't match.
  const [checked, setChecked] = useState<
    { kind: "zip"; zip: string } | { kind: "city"; match: CityMatch } | { kind: "unknown"; text: string } | null
  >(null);
  const [hint, setHint] = useState(false);

  const planParam = plan ? `plan=${plan}` : "";
  const muted = dark ? "text-white/80" : "text-slate-600";
  const box = `mt-4 rounded-2xl p-4 ${dark ? "bg-white/10" : "bg-res-mist"}`;
  const startButton = "mt-3 inline-block rounded-full bg-res-teal-dark px-6 py-3 font-semibold text-white hover:bg-res-navy";

  return (
    <div id="check" className="scroll-mt-24">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag?.("event", "check_address");
          const text = value.trim();
          const zip = text.replace(/\s/g, "");
          if (/^\d{5}$/.test(zip)) {
            setHint(false);
            setChecked({ kind: "zip", zip });
          } else if (/^\d+$/.test(zip) || text.length < 2) {
            setHint(true);
            setChecked(null);
          } else {
            setHint(false);
            const match = findServedPlace(text);
            setChecked(match ? { kind: "city", match } : { kind: "unknown", text });
          }
        }}
        className="flex gap-2"
        // WebMCP: lets in-browser AI agents check an address against the service area.
        {...{
          toolname: "check_service_area",
          tooldescription: "Check whether Doorstep Disposal's trash can valet service covers a ZIP code or city in San Diego County.",
        }}
      >
        <label htmlFor="zip-check" className="sr-only">Your ZIP code or city</label>
        <input
          id="zip-check"
          name="place"
          list="zip-check-places"
          autoComplete="off"
          maxLength={60}
          placeholder="ZIP code or city"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setChecked(null);
            setHint(false);
          }}
          className="flex-1 min-w-0 rounded-full border-2 border-slate-300 bg-white px-5 py-3 text-base text-res-navy focus:border-res-teal focus:outline-none"
        />
        <datalist id="zip-check-places">
          {suggestions.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <button
          type="submit"
          className={`shrink-0 rounded-full bg-res-teal-dark px-6 py-3 font-semibold text-white transition-colors ${dark ? "hover:bg-res-teal" : "hover:bg-res-navy"}`}
        >
          Check
        </button>
      </form>
      {hint && (
        <p className={`mt-2 text-sm ${muted}`} role="alert">
          Enter a 5-digit ZIP code or a city name.
        </p>
      )}

      {checked?.kind === "zip" && isServiceZip(checked.zip) && (
        <div className={box} role="status">
          <p className="font-semibold">Good news: we serve {checked.zip}.</p>
          <Link href={`/residential/signup?zip=${checked.zip}${planParam ? `&${planParam}` : ""}`} className={startButton}>
            Start sign-up
          </Link>
        </div>
      )}

      {checked?.kind === "zip" && !isServiceZip(checked.zip) && (
        <div className={box} role="status">
          <p className="font-semibold">We don&apos;t serve {checked.zip} yet.</p>
          <p className="text-sm mt-1 opacity-90">Join the waitlist. We&apos;ll reach out when we start in your area.</p>
          <WaitlistForm zip={checked.zip} dark={dark} />
        </div>
      )}

      {checked?.kind === "city" && (
        <div className={box} role="status">
          <p className="font-semibold">Good news: we serve {checked.match.name}.</p>
          {checked.match.slug && (
            <p className="text-sm mt-1 opacity-90">
              See{" "}
              <Link href={`/residential/${checked.match.slug}`} className="font-semibold underline underline-offset-2">
                {checked.match.name} ZIP codes and trash day
              </Link>
              .
            </p>
          )}
          <Link href={`/residential/signup${planParam ? `?${planParam}` : ""}`} className={startButton}>
            Start sign-up
          </Link>
        </div>
      )}

      {checked?.kind === "unknown" && (
        <div className={box} role="status">
          <p className="font-semibold">We don&apos;t serve &ldquo;{checked.text}&rdquo; yet, or we couldn&apos;t find it.</p>
          <p className="text-sm mt-1 opacity-90">Enter your 5-digit ZIP code to check, or to join the waitlist for your area.</p>
        </div>
      )}
    </div>
  );
}
