"use client";
import { useState } from "react";
import { IconCircleCheck } from "@tabler/icons-react";
import { residential, planById, money } from "@/config/residential";
import DraftNotice from "@/components/DraftNotice";
import { createDraft } from "@/lib/client/form-draft";
import { trackEvent } from "@/lib/client/gtag";

const input = "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base focus:border-res-teal focus:outline-none";
const label = "block text-sm font-semibold mb-1.5";

// Email, phone and address only. Goes through the contact route with topic "trial".
export default function FreeTrialForm() {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const [draft] = useState(() => createDraft("trial"));
  const weekly = planById("weekly")!;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("sending");
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch("/api/residential/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, topic: "trial" }),
    }).catch(() => null);
    if (res?.ok) {
      draft.done({ email: data.email, phone: data.phone });
      trackEvent("free_trial_form");
      return setState("done");
    }
    setError((await res?.json().catch(() => null))?.error ?? `Something went wrong. Please call or text us at ${residential.contact.phone}.`);
    setState("error");
  }

  if (state === "done") {
    return (
      <div className="rounded-2xl bg-res-mist p-6" role="status">
        <IconCircleCheck size={40} className="text-res-teal-dark" aria-hidden="true" />
        <p className="mt-2 text-xl font-bold">Thanks! We got your request.</p>
        <p className="mt-1 text-slate-700">We&apos;ll call you to set up your free trial.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} onInput={draft.onInput} className="grid gap-5">
      <DraftNotice />
      <div>
        <label htmlFor="email" className={label}>Email</label>
        <input id="email" name="email" type="email" required maxLength={200} autoComplete="email" className={input} />
      </div>
      <div>
        <label htmlFor="phone" className={label}>Phone</label>
        <input id="phone" name="phone" type="tel" required maxLength={40} autoComplete="tel" className={input} />
      </div>
      <div>
        <label htmlFor="address" className={label}>Property address</label>
        <input id="address" name="address" required maxLength={200} autoComplete="street-address" placeholder="Street, city and ZIP code" className={input} />
      </div>
      {/* The trial turns into a paid plan (Adil, 2026-12-24). Keep the price, renewal and how to cancel next to the button.
          The length isn't shown (Adil, 2026-12-24), so we tell them the end date before they save a card. */}
      <div className="rounded-2xl bg-res-mist p-4 text-sm text-slate-700">
        <p className="font-semibold text-res-navy">After your free trial</p>
        <p className="mt-1">
          Your trial continues as a paid plan: {money(weekly.basePrice)} per month for up to {weekly.includedBins} cans on our month-to-month plan, renewing each month until you cancel. Extra cans are {money(weekly.extraBinPrice)} each per month.
        </p>
        <p className="mt-2">
          Cancel before your trial ends and you won&apos;t be charged. Call or text {residential.contact.phone}, or email {residential.contact.email}.
        </p>
        <p className="mt-2">Nothing starts until we&apos;ve talked with you. We&apos;ll tell you the date your trial ends, then you&apos;ll choose your plan and save a card.</p>
      </div>
      {state === "error" && <p className="text-sm text-red-600" role="alert">{error}</p>}
      <button type="submit" disabled={state === "sending"} className="rounded-full bg-res-teal-dark px-6 py-3.5 text-lg font-semibold text-white hover:bg-res-navy disabled:opacity-60">
        {state === "sending" ? "Sending…" : "Request my free trial"}
      </button>
      <p className="text-xs text-slate-500">
        We use your details only to contact you about our service. We don&apos;t sell your information. See our{" "}
        <a href="/privacy" target="_blank" className="underline underline-offset-2">Privacy Notice</a>.
      </p>
    </form>
  );
}
