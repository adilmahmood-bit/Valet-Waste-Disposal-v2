"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { countsVisit, GA_ID, isOwnBrowser, setUpGtag, trackEvent } from "@/lib/client/gtag";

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
//   Key events (counted as leads) in GA4 since 2026-12-31: sign_up, quote_request, contact_form,
//   free_trial_form, click_call, click_text. If one is renamed here, star the new name in GA4 too.
const HUBSPOT_PORTAL_ID = "246187700";
const CLARITY_ID = "ze8pdezj8r"; // clarity.microsoft.com project for yourdoorstepdisposal.com
const WAIT_MS = 5000;
const FIRST_TOUCH = ["pointerdown", "touchstart", "keydown", "scroll", "wheel"];

// Confirms on screen what ?analytics=off or ?analytics=on did (proxy.ts sets the cookie).
const neverChanges = () => () => {};
function choiceNote() {
  const choice = new URLSearchParams(window.location.search).get("analytics");
  if (choice !== "off" && choice !== "on") return "";
  if (isOwnBrowser() !== (choice === "off")) return "That didn't save. Allow cookies for this site, then open the link again.";
  return choice === "off" ? "Done. Visits from this browser to this site are no longer counted." : "Done. Visits from this browser to this site are counted again.";
}

export default function Analytics() {
  const path = usePathname() ?? "";
  const [ready, setReady] = useState(false);
  // Never track the admin tools, the customer account pages (sign-in link URLs carry a
  // one-time token, and session recordings would show customers' addresses). countsVisit() also leaves out
  // test copies of the site and our own browsers.
  const enabled = !path.startsWith("/admin") && !path.startsWith("/account") && process.env.NODE_ENV === "production";

  useEffect(() => {
    if (!enabled || ready) return;
    const start = () => {
      if (countsVisit()) setReady(true);
    };
    const timer = setTimeout(start, WAIT_MS);
    FIRST_TOUCH.forEach((e) => window.addEventListener(e, start, { once: true, passive: true }));
    return () => {
      clearTimeout(timer);
      FIRST_TOUCH.forEach((e) => window.removeEventListener(e, start));
    };
  }, [enabled, ready]);

  // One listener for every call and text link on the site (the sticky bar, header, footer and pages).
  useEffect(() => {
    if (!enabled || !countsVisit()) return;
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

  // key={path}: a new page starts a fresh note, so it goes away once you click on.
  return (
    <>
      <ChoiceNote key={path} />
      {enabled && ready && <Trackers />}
    </>
  );
}

function ChoiceNote() {
  const note = useSyncExternalStore(neverChanges, choiceNote, () => "");
  if (!note) return null;
  return (
    <p role="status" className="fixed inset-x-4 top-4 z-[100] mx-auto max-w-md rounded-xl bg-slate-900 px-4 py-3 text-center text-sm text-white shadow-lg">
      {note}
    </p>
  );
}

function Trackers() {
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
