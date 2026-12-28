"use client";
import { useId, useState } from "react";
import Link from "next/link";
import { residential, enabledPlans, chatbotOn } from "@/config/residential";
import { trackEvent } from "@/lib/client/gtag";
import { cityPages } from "./cities";
import { checkPlace, type PlaceCheck } from "./servedPlaces";
import WaitlistForm from "./WaitlistForm";
import AddToCart from "./AddToCart";
import { OPEN_CHAT } from "./ChatWidget";

// "Do we serve you?" box: takes a 5-digit ZIP code or a city / neighborhood name. When we do, the
// visitor picks between adding a plan to the cart, sending us a message and the chat assistant (Adnan, 2026-12-24).
// `bar` is the copy in the bar that follows the page (StickyCta); #check stays on the main one.
// `onServed` (the cart) takes over from the buttons when we serve the area.

// Suggestions shown as you type.
const suggestions = Array.from(new Set([...cityPages.map((c) => c.name), ...residential.serviceCities])).sort();

export default function ZipCheck({ plan, dark = false, bar = false, onServed }: { plan?: string; dark?: boolean; bar?: boolean; onServed?: (area: string) => void }) {
  const [value, setValue] = useState("");
  // What was checked: a ZIP code, a place we serve, or a place we couldn't match.
  const [checked, setChecked] = useState<PlaceCheck | null>(null);
  const [hint, setHint] = useState(false);

  const id = useId();
  const muted = dark ? "text-white/80" : "text-slate-600";
  const box = `mt-4 rounded-2xl p-4 ${bar ? "bg-res-navy/30" : dark ? "bg-white/10" : "bg-res-mist"}`;

  return (
    <div id={bar ? undefined : "check"} className="scroll-mt-24">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const result = checkPlace(value);
          // Every check, plus one event for where it was: in our area, outside it, or not recognized.
          // Separate names show up in Google Analytics without setting up a custom dimension.
          const area = result.kind === "city" || (result.kind === "zip" && result.served) ? "in_area" : result.kind === "zip" ? "out_of_area" : result.kind === "partial" ? "needs_zip" : "unknown";
          trackEvent("check_address", { service_area: area });
          trackEvent(`check_address_${area}`);
          if (onServed && area === "in_area") return onServed(result.kind === "city" ? result.match.name : result.kind === "zip" ? result.zip : "");
          setHint(result.kind === "invalid");
          setChecked(result.kind === "invalid" ? null : result);
        }}
        className="flex gap-2"
      >
        <label htmlFor={`${id}-place`} className="sr-only">Your ZIP code or city</label>
        <input
          id={`${id}-place`}
          name="place"
          list={`${id}-places`}
          autoComplete="off"
          maxLength={120}
          placeholder="ZIP code or city"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setChecked(null);
            setHint(false);
          }}
          className="flex-1 min-w-0 rounded-full border-2 border-slate-300 bg-white px-5 py-3 text-base text-res-navy focus:border-res-teal focus:outline-none"
        />
        <datalist id={`${id}-places`}>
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
          <NextSteps zip={checked.zip} plan={plan} dark={dark} bar={bar} />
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
          <NextSteps place={checked.match.name} plan={plan} dark={dark} bar={bar} />
        </div>
      )}

      {checked?.kind === "partial" && (
        <div className={box} role="status">
          <p className="font-semibold">We serve parts of {checked.name}.</p>
          <p className="text-sm mt-1 opacity-90">Enter your 5-digit ZIP code above to check yours.</p>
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

// The ways forward once we know we serve them.
function NextSteps({ zip, place, plan, dark, bar }: { zip?: string; place?: string; plan?: string; dark: boolean; bar: boolean }) {
  const contact = new URLSearchParams({ place: zip ?? place ?? "" }).toString();
  const button = "block w-full rounded-full border-2 px-5 py-3 text-center font-semibold transition-colors";
  const note = `mt-1.5 text-center text-xs ${dark ? "text-white/80" : "text-slate-600"}`;
  const secondary = `${button} ${bar ? "border-white/70 text-white hover:border-white hover:bg-white hover:text-res-navy" : dark ? "border-res-teal-dark bg-res-teal-dark text-white hover:border-res-teal hover:bg-res-teal" : "border-res-teal-dark bg-res-teal-dark text-white hover:border-res-navy hover:bg-res-navy"}`;
  return (
    <div className="mt-3 grid gap-3">
      <div>
        {/* Keeps a plan already in the cart. With none yet this adds the first one; the cart lets them change it. */}
        <AddToCart
          plan={plan && enabledPlans().some((p) => p.id === plan) ? plan : undefined}
          area={zip ?? place}
          className={`${button} border-res-teal-dark bg-res-teal-dark text-white ${dark ? "hover:border-res-teal hover:bg-res-teal" : "hover:border-res-navy hover:bg-res-navy"}`}
        />
        <p className={note}>Pick your plan and check out yourself.</p>
      </div>
      <div className={chatbotOn ? "grid grid-cols-2 gap-3" : ""}>
        <Link
          href={`/contact?${contact}`}
          onClick={() => trackEvent("choose_contact")}
          className={secondary}
        >
          Contact us
        </Link>
        {chatbotOn && (
          <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_CHAT))} className={secondary}>Chat with us</button>
        )}
      </div>
    </div>
  );
}
