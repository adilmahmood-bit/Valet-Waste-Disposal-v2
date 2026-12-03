"use client";

import { useEffect } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";

// Site-wide analytics, loaded after the page finishes loading (lazyOnload) so they never compete
// with the hero image or delay the page becoming interactive. Both are listed in the privacy notice (/privacy); update it if this changes.
// - HubSpot tracking code: records page views and links them to a contact when someone submits
//   a form. The residential sign-up API already forwards the hubspotutk cookie it sets.
// - Microsoft Clarity: heatmaps and session replays. Leave CLARITY_ID empty to turn it off.
// - Google Analytics 4: page views and visits. Page changes inside the site are counted by GA4's
//   Enhanced measurement ("page changes based on browser history events", on by default).
//   Leave GA_ID empty to turn it off.
// - GA4 events (no personal data sent): click_call (tel: links), click_text (sms: links),
//   check_address (ZIP/city check on the site), sign_up (finished sign-up, from the thanks page).
//   Mark them as key events in GA4 (Admin > Events) to count them as conversions.
const HUBSPOT_PORTAL_ID = "246187700";
const CLARITY_ID = "ze8pdezj8r"; // clarity.microsoft.com project for yourdoorstepdisposal.com
const GA_ID = "G-4EST8B3VW9"; // GA4 property "valetwastedisposal.com", web stream for yourdoorstepdisposal.com

export default function Analytics() {
  const path = usePathname() ?? "";
  // One listener for every call and text link on the site (the sticky bar, header, footer and pages).
  useEffect(() => {
    const send = (name: string) => (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag?.("event", name);
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      const href = a?.getAttribute("href") ?? "";
      if (href.startsWith("tel:")) send("click_call");
      else if (href.startsWith("sms:")) send("click_text");
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  // Never track the admin tools, the customer account pages (sign-in link URLs carry a
  // one-time token, and session recordings would show customers' addresses), or local dev/preview (keeps test visits out of the reports).
  if (path.startsWith("/admin") || path.startsWith("/account") || process.env.NODE_ENV !== "production") return null;

  return (
    <>
      <Script id="hs-script-loader" src={`https://js-na2.hs-scripts.com/${HUBSPOT_PORTAL_ID}.js`} strategy="lazyOnload" />
      {CLARITY_ID && (
        <Script id="ms-clarity" strategy="lazyOnload">
          {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${CLARITY_ID}");`}
        </Script>
      )}
      {GA_ID && (
        <>
          <Script id="ga-src" src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="lazyOnload" />
          <Script id="ga-init" strategy="lazyOnload">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');`}
          </Script>
        </>
      )}
    </>
  );
}
