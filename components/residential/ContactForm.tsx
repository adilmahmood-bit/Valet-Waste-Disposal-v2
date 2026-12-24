"use client";

import { useState } from "react";
import { IconCircleCheck } from "@tabler/icons-react";
import { residential } from "@/config/residential";
import DraftNotice from "@/components/DraftNotice";
import { createDraft } from "@/lib/client/form-draft";
import { trackEvent } from "@/lib/client/gtag";

const input = "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base focus:border-res-teal focus:outline-none";
const label = "block text-sm font-semibold mb-1.5";

// Email, phone (optional) and an open message. Kept this short on purpose (Adnan, 2026-12-23).
// `message` starts the message box with the questions for a topic (contactTopics.ts).
// `place` is the ZIP or city they checked before coming here; it goes along with the message.
export default function ContactForm({ place, message }: { place?: string; message?: string }) {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const [draft] = useState(() => createDraft("contact"));
  const { contact } = residential;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("sending");
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch("/api/residential/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, place }),
    }).catch(() => null);
    if (res?.ok) {
      draft.done({ email: data.email, phone: data.phone });
      trackEvent("contact_form");
      return setState("done");
    }
    setError((await res?.json().catch(() => null))?.error ?? `Something went wrong. Please call or text us at ${contact.phone}.`);
    setState("error");
  }

  if (state === "done") {
    return (
      <div className="rounded-2xl bg-res-mist p-6" role="status">
        <IconCircleCheck size={40} className="text-res-teal-dark" aria-hidden="true" />
        <p className="mt-2 text-xl font-bold">Thanks! We got your message.</p>
        <p className="mt-1 text-slate-700">We&apos;ll get back to you soon.</p>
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
        <label htmlFor="phone" className={label}>Phone <span className="font-normal text-slate-500">(optional)</span></label>
        <input id="phone" name="phone" type="tel" maxLength={40} autoComplete="tel" className={input} />
      </div>
      <div>
        <label htmlFor="message" className={label}>How can we help you?</label>
        <textarea id="message" name="message" required rows={message ? 9 : 5} maxLength={3000} defaultValue={message} className={input} />
      </div>
      {state === "error" && <p className="text-sm text-red-600" role="alert">{error}</p>}
      <button type="submit" disabled={state === "sending"} className="rounded-full bg-res-teal-dark px-6 py-3.5 text-lg font-semibold text-white hover:bg-res-navy disabled:opacity-60">
        {state === "sending" ? "Sending…" : "Send"}
      </button>
      <p className="text-xs text-slate-500">
        We use your details only to contact you about our service. We don&apos;t sell your information. See our{" "}
        <a href="/privacy" target="_blank" className="underline underline-offset-2">Privacy Notice</a>.
      </p>
    </form>
  );
}
