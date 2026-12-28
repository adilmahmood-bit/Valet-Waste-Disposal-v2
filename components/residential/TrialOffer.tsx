"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconX } from "@tabler/icons-react";
import { planById, money } from "@/config/residential";
import { trackEvent } from "@/lib/client/gtag";

// "Before you go" free trial offer (Adil, 2026-12-28). Opens when the mouse leaves the page, so never on
// phones. Shown once per browser every SHOW_AGAIN_DAYS, and never on pages where someone is already signing up.
const KEY = "doorstep_trial_offer";
const SHOW_AGAIN_DAYS = 30;
const WAIT_MS = 3000;
const SKIP = /\/(free-trial|signup|cart|thanks|contact|terms|privacy)(\/|$)/;

function seenLately() {
  try {
    return Date.now() - Number(localStorage.getItem(KEY)) < SHOW_AGAIN_DAYS * 86_400_000;
  } catch {
    return true; // Can't remember it was shown, so don't risk showing it over and over.
  }
}

export default function TrialOffer() {
  const path = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const weekly = planById("weekly")!;

  useEffect(() => {
    if (SKIP.test(path) || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const from = Date.now();
    const page = document.documentElement;
    const onLeave = (e: MouseEvent) => {
      // Moving onto the scrollbar isn't leaving.
      if (e.clientX >= page.clientWidth && e.clientX < window.innerWidth) return;
      if (Date.now() - from < WAIT_MS || seenLately()) return;
      // Not while typing in a form, or with the chat or a menu open.
      if (document.activeElement?.matches("input, textarea, select") || document.querySelector('[role="dialog"], dialog[open]')) return;
      try {
        localStorage.setItem(KEY, String(Date.now()));
      } catch {
        return;
      }
      setOpen(true);
      trackEvent("trial_offer_shown");
    };
    page.addEventListener("mouseleave", onLeave);
    return () => page.removeEventListener("mouseleave", onLeave);
  }, [path]);

  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);

  if (!open) return null;
  const close = () => dialog.current?.close();
  return (
    <dialog
      ref={dialog}
      aria-labelledby="trial-offer-title"
      onClose={() => setOpen(false)}
      onClick={(e) => e.target === e.currentTarget && close()}
      className="m-auto w-[min(54rem,calc(100vw-2rem))] overflow-hidden rounded-3xl bg-white p-0 text-res-navy shadow-2xl backdrop:bg-res-navy/70"
    >
      <div className="grid md:grid-cols-2">
        <div className="relative hidden min-h-[26rem] md:block">
          <Image src="/our-work/trash-can-valet-solana-beach.jpg" alt="" fill sizes="600px" className="object-cover object-[62%_50%]" />
        </div>
        <div className="flex flex-col justify-center px-6 py-12 text-center md:px-10">
          <h2 id="trial-offer-title" className="text-3xl font-bold leading-tight md:text-4xl">
            Before you go, <span className="block text-res-teal-dark">try us free</span>
          </h2>
          <p className="mt-4 text-slate-700">We&apos;ll take your cans to the curb and bring them back, free. Tell us where they are and we&apos;ll call you to set it up.</p>
          <Link
            href="/residential/free-trial"
            onClick={() => {
              trackEvent("trial_offer_click");
              close();
            }}
            className="mt-7 rounded-full bg-res-teal-dark px-6 py-3.5 text-lg font-semibold text-white hover:bg-res-navy"
          >
            Get my free trial
          </Link>
          <button type="button" onClick={close} className="mx-auto mt-3 rounded-full px-4 py-2 font-semibold text-slate-600 hover:text-res-navy">No, thanks</button>
          {/* Keep in step with the terms on the free trial form. */}
          <p className="mt-4 text-xs text-slate-600">
            After the trial it continues as a paid plan, {money(weekly.basePrice)} a month for up to {weekly.includedBins} cans, until you cancel. Cancel before it ends and you won&apos;t be charged.
          </p>
        </div>
      </div>
      <button type="button" onClick={close} aria-label="Close" className="absolute top-3 right-3 rounded-full p-2 hover:bg-res-mist"><IconX size={24} aria-hidden="true" /></button>
    </dialog>
  );
}
