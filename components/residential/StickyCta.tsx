"use client";

import { useEffect, useState } from "react";
import { IconMessage, IconPhone } from "@tabler/icons-react";
import { residential } from "@/config/residential";
import ZipCheck from "./ZipCheck";

// The call to action that follows visitors down the page. Pages using it need a ZipCheck (#check).
// Phones: a bottom bar that jumps to the ZIP check, or texts/calls.
// Tablets and up: once the main ZIP check scrolls out of view, a copy of it sits at the top of the screen.
export default function StickyCta() {
  const { contact } = residential;
  const [past, setPast] = useState(false);

  useEffect(() => {
    const check = document.getElementById("check");
    if (!check) return;
    const seen = new IntersectionObserver(([e]) => setPast(!e.isIntersecting && e.boundingClientRect.top < 0));
    seen.observe(check);
    return () => seen.disconnect();
  }, []);

  const link = "inline-flex items-center gap-1.5 rounded-full border-2 border-white/60 px-4 py-2.5 text-sm font-semibold hover:border-white";
  return (
    <>
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 px-4 py-2.5 flex gap-2">
        <a href="#check" className="flex-1 text-center rounded-full bg-res-teal-dark text-white font-semibold py-3">Check my address</a>
        <a href={`sms:${contact.phoneHref}`} aria-label={`Text ${contact.phone}`} className="inline-flex items-center gap-1 px-3 rounded-full border-2 border-res-teal-dark bg-res-teal-dark text-white text-sm font-semibold">
          <IconMessage size={18} aria-hidden="true" /> Text
        </a>
        <a href={`tel:${contact.phoneHref}`} aria-label={`Call ${contact.phone}`} className="inline-flex items-center gap-1 px-3 rounded-full border-2 border-res-teal-dark bg-res-teal-dark text-white text-sm font-semibold">
          <IconPhone size={18} aria-hidden="true" /> Call
        </a>
      </div>

      {past && (
        <div role="region" aria-label="Check if we serve your street" className="hidden md:block fixed top-0 inset-x-0 z-40 bg-res-teal-dark text-white shadow-lg">
          <div className="max-w-6xl mx-auto px-4 py-3 flex items-start gap-6">
            <p className="hidden lg:block py-3 font-semibold whitespace-nowrap">Do we serve your street?</p>
            {/* The bar is teal, so its teal buttons turn navy (Adil, 2026-12-24). Covers everything ZipCheck shows. */}
            <div className="flex-1 max-w-lg [--color-res-teal-dark:var(--color-res-navy)] [--color-res-teal:#0E2234]">
              <ZipCheck dark bar />
            </div>
            <div className="ml-auto flex gap-2 py-0.5">
              <a href={`sms:${contact.phoneHref}`} aria-label={`Text ${contact.phone}`} className={link}>
                <IconMessage size={18} aria-hidden="true" /> Text
              </a>
              <a href={`tel:${contact.phoneHref}`} aria-label={`Call ${contact.phone}`} className={link}>
                <IconPhone size={18} aria-hidden="true" /> Call
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
