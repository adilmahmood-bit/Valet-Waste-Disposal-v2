"use client";
import { useState } from "react";
import { IconBellRinging } from "@tabler/icons-react";
import { trackEvent } from "@/lib/client/gtag";
import { ALERTS_THROUGH, EMAIL_CONSENT, MAX_ALERT_PROPERTIES } from "./holidayAlertCopy";

const DAYS = [["Mon", "Monday"], ["Tue", "Tuesday"], ["Wed", "Wednesday"], ["Thu", "Thursday"], ["Fri", "Friday"]];

type Property = { id: number; city: string; trashDay: string };
const through = ALERTS_THROUGH.slice(0, 4);
type Result = { label: string; moves: string[] };

// "Tell me when a holiday moves trash day" sign-up, by email, for one or more properties.
export default function HolidayAlertForm({ groups }: { groups: { label: string; areas: { slug: string; name: string }[] }[] }) {
  const [properties, setProperties] = useState<Property[]>([{ id: 0, city: "", trashDay: "" }]);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [results, setResults] = useState<Result[]>([]);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");
  const many = properties.length > 1;

  const change = (id: number, patch: Partial<Property>) => setProperties((all) => all.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  // A new property starts with the same city, since hosts often have several in one area.
  const add = () => setProperties((all) => [...all, { id: Math.max(...all.map((p) => p.id)) + 1, city: all[all.length - 1].city, trashDay: "" }]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("sending");
    const data = new FormData(e.currentTarget);
    const res = await fetch("/api/residential/holiday-alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: data.get("email"), website: data.get("website"), properties: properties.map(({ city, trashDay }) => ({ city, trashDay })) }),
    }).catch(() => null);
    const body = await res?.json().catch(() => null);
    if (res?.ok) {
      setResults(body?.properties ?? []);
      setConfirm(!!body?.confirm);
      trackEvent("holiday_alert_signup");
      setState("done");
      return;
    }
    setError(body?.error ?? "Something went wrong. Please try again.");
    setState("error");
  }

  const input = "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base focus:border-res-teal focus:outline-none";
  const label = "block text-sm font-semibold mb-1.5";
  const link = "font-semibold text-res-teal-dark underline underline-offset-4";

  return (
    <section id="holiday-alerts" className="scroll-mt-4 my-6 rounded-2xl bg-res-mist p-5 md:p-6" aria-labelledby="holiday-alerts-heading">
      <h3 id="holiday-alerts-heading" className="flex items-center gap-2 text-xl font-bold">
        <IconBellRinging size={24} className="shrink-0 text-res-teal-dark" aria-hidden="true" /> Get a heads-up before holiday weeks
      </h3>
      {state === "done" ? (
        <div role="status">
          <p className="mt-2 font-semibold">
            {confirm
              ? "Check your email. You unsubscribed before, so open the link we just sent to turn alerts back on."
              : results.some((r) => r.moves.length) ? "You're on the list. We'll email you a few days before each of these changes:" : `Good news: no holiday moves your pickup through ${through}. Set your cans out as usual.`}
          </p>
          {results.some((r) => r.moves.length) && (
            <>
              {results.map((r) => (
                <div key={r.label} className="mt-3">
                  <p className="font-semibold text-res-teal-dark">{r.label}</p>
                  {r.moves.length ? (
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-slate-700">{r.moves.map((m) => <li key={m}>{m}</li>)}</ul>
                  ) : (
                    <p className="mt-1 text-slate-700">No holiday moves this pickup through {through}.</p>
                  )}
                </div>
              ))}
              <p className="mt-3 text-sm text-slate-600">Other weeks, pickup days stay the same.</p>
            </>
          )}
        </div>
      ) : (
        <>
          <p className="mt-1 text-slate-700">
            Free, for any home in these cities. Tell us your trash day and we&apos;ll show you which holidays move it, then email you a few
            days before. Have more than one property? Add them all.
          </p>
          <form onSubmit={submit} className="mt-4 grid gap-4">
            {properties.map((p, i) => (
              <fieldset key={p.id} className={many ? "rounded-xl border border-slate-300 p-4" : ""}>
                <legend className={many ? "px-1 text-sm font-semibold" : "sr-only"}>{many ? `Property ${i + 1}` : "Your property"}</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`alert-city-${p.id}`} className={label}>City or neighborhood</label>
                    <select id={`alert-city-${p.id}`} required value={p.city} onChange={(e) => change(p.id, { city: e.target.value })} className={input}>
                      <option value="" disabled>Choose one</option>
                      {groups.map((g) => (
                        <optgroup key={g.label} label={g.label}>
                          {g.areas.map((a) => <option key={a.slug} value={a.slug}>{a.name}</option>)}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor={`alert-day-${p.id}`} className={label}>Trash day</label>
                    <select id={`alert-day-${p.id}`} required value={p.trashDay} onChange={(e) => change(p.id, { trashDay: e.target.value })} className={input}>
                      <option value="" disabled>Choose one</option>
                      {DAYS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </div>
                </div>
                {many && (
                  <button type="button" onClick={() => setProperties((all) => all.filter((x) => x.id !== p.id))} className={`mt-3 text-sm ${link}`} aria-label={`Remove property ${i + 1}`}>
                    Remove
                  </button>
                )}
              </fieldset>
            ))}
            {properties.length < MAX_ALERT_PROPERTIES && (
              <button type="button" onClick={add} className={`justify-self-start ${link}`}>+ Add another property</button>
            )}
            <div>
              <label htmlFor="alert-email" className={label}>Email</label>
              <input id="alert-email" name="email" type="email" required autoComplete="email" className={input} />
            </div>
            {/* Hidden from people; bots that fill every field are ignored. */}
            <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
            {state === "error" && <p className="text-sm text-red-600" role="alert">{error}</p>}
            <button type="submit" disabled={state === "sending"} className="justify-self-start rounded-full bg-res-teal-dark px-6 py-3 font-semibold text-white hover:bg-res-navy disabled:opacity-60">
              {state === "sending" ? "Signing up…" : "Get holiday alerts"}
            </button>
            <p className="text-xs text-slate-600">
              {EMAIL_CONSENT} See our <a href="/privacy" target="_blank" className="underline underline-offset-2">Privacy Notice</a>.
            </p>
          </form>
        </>
      )}
    </section>
  );
}
