"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { GA_ID, setUpGtag, trackEvent } from "@/lib/client/gtag";

// Site-wide analytics. They wait for the visitor's first tap, scroll or key press, or WAIT_MS if they
// do nothing, so they never freeze the page while it is opening (they were most of the blocking time on
// phones, 2026-12-13). Someone who leaves before that without touching the page isn't counted.
// All are listed in the privacy notice (/privacy); update it if this changes.
// - HubSpot tracking code: records page views and links them to a contact when someone submits
//   a form. The residential sign-up API already forwards the hubspotutk cookie it sets.
// - Microsoft Clarity: heatmaps and session replays. Leave CLARITY_ID empty to turn it off.
// - Google Analytics 4: page views and visits. Page changes inside the site are counted by GA4's
//   Enhanced measurement ("page changes based on browser history events", on by default).
//   The ID is in lib/client/gtag.ts.
// - GA4 events (no personal data sent): click_call (tel: links), click_text (sms: links),
//   check_address (ZIP/city check on the site), sign_up (finished sign-up, from the thanks page).
//   Mark them as key events in GA4 (Admin > Events) to count them as conversions.
const HUBSPOT_PORTAL_ID = "246187700";
const CLARITY_ID = "ze8pdezj8r"; // clarity.microsoft.com project for yourdoorstepdisposal.com
const WAIT_MS = 5000;
const FIRST_TOUCH = ["pointerdown", "touchstart", "keydown", "scroll", "wheel"];

export default function Analytics() {
  const path = usePathname() ?? "";
  const [ready, setReady] = useState(false);
  // Never track the admin tools, the customer account pages (sign-in link URLs carry a
  // one-time token, and session recordings would show customers' addresses), or local dev/preview (keeps test visits out of the reports).
  const enabled = !path.startsWith("/admin") && !path.startsWith("/account") && process.env.NODE_ENV === "production";

  useEffect(() => {
    if (!enabled || ready) return;
    const start = () => setReady(true);
    const timer = setTimeout(start, WAIT_MS);
    FIRST_TOUCH.forEach((e) => window.addEventListener(e, start, { once: true, passive: true }));
    return () => {
      clearTimeout(timer);
      FIRST_TOUCH.forEach((e) => window.removeEventListener(e, start));
    };
  }, [enabled, ready]);

  // One listener for every call and text link on the site (the sticky bar, header, footer and pages).
  useEffect(() => {
    if (!enabled) return;
    setUpGtag();
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      const href = a?.getAttribute("href") ?? "";
      if (href.startsWith("tel:")) trackEvent("click_call");
      else if (href.startsWith("sms:")) trackEvent("click_text");
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [enabled]);

  if (!enabled || !ready) return null;

  return (
    <>
      <Script id="hs-script-loader" src={`https://js-na2.hs-scripts.com/${HUBSPOT_PORTAL_ID}.js`} strategy="lazyOnload" />
      {CLARITY_ID && (
        <Script id="ms-clarity" strategy="lazyOnload">
          {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${CLARITY_ID}");`}
        </Script>
      )}
      <Script id="ga-src" src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="lazyOnload" />
    </>
  );
}
