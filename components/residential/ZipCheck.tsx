"use client";
import { useState } from "react";
import Link from "next/link";
import { residential } from "@/config/residential";
import { trackEvent } from "@/lib/client/gtag";
import { cityPages } from "./cities";
import { checkPlace, type PlaceCheck } from "./servedPlaces";
import WaitlistForm from "./WaitlistForm";

// "Do we serve you?" box: takes a 5-digit ZIP code or a city / neighborhood name.

// Suggestions shown as you type.
const suggestions = Array.from(new Set([...cityPages.map((c) => c.name), ...residential.serviceCities])).sort();

export default function ZipCheck({ plan, dark = false }: { plan?: string; dark?: boolean }) {
  const [value, setValue] = useState("");
  // What was checked: a ZIP code, a place we serve, or a place we couldn't match.
  const [checked, setChecked] = useState<PlaceCheck | null>(null);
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
          const result = checkPlace(value);
          // Every check, plus one event for where it was: in our area, outside it, or not recognized.
          // Separate names show up in Google Analytics without setting up a custom dimension.
          const area = result.kind === "city" || (result.kind === "zip" && result.served) ? "in_area" : result.kind === "zip" ? "out_of_area" : "unknown";
          trackEvent("check_address", { service_area: area });
          trackEvent(`check_address_${area}`);
          setHint(result.kind === "invalid");
          setChecked(result.kind === "invalid" ? null : result);
        }}
        className="flex gap-2"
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

      {checked?.kind === "zip" && checked.served && (
        <div className={box} role="status">
          <p className="font-semibold">Good news: we serve {checked.zip}.</p>
          <Link href={`/residential/signup?zip=${checked.zip}${planParam ? `&${planParam}` : ""}`} className={startButton}>
            Start sign-up
          </Link>
        </div>
      )}

      {checked?.kind === "zip" && !checked.served && (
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
