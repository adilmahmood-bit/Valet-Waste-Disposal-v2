import { DOORSTEP, SKIP_COOKIE, VALET } from "@/lib/sites";

// Google Analytics 4 events. The GA script itself loads a little later (components/Analytics.tsx);
// anything sent before then waits in dataLayer and is counted once it arrives.
export const GA_ID = "G-4EST8B3VW9"; // GA4 property "valetwastedisposal.com", web stream for yourdoorstepdisposal.com

// Only visits to the two real websites count, not localhost or Hostinger preview URLs, and not Adil's or
// Adnan's own browsers (proxy.ts marks those with a cookie).
const LIVE_HOSTS = [DOORSTEP, VALET].map((url) => new URL(url).hostname);

export const isOwnBrowser = () => document.cookie.split("; ").includes(`${SKIP_COOKIE}=1`);

export function countsVisit() {
  return process.env.NODE_ENV === "production" && LIVE_HOSTS.includes(window.location.hostname) && !isOwnBrowser();
}

type GtagWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };

export function setUpGtag() {
  const w = window as GtagWindow;
  if (w.gtag) return w.gtag;
  const queue = (w.dataLayer ??= []);
  // gtag.js only understands the `arguments` object here, not a plain array.
  w.gtag = function () {
    // eslint-disable-next-line prefer-rest-params
    queue.push(arguments);
  };
  w.gtag("js", new Date());
  w.gtag("config", GA_ID);
  return w.gtag;
}

export function trackEvent(name: string, params?: Record<string, string>) {
  if (!countsVisit()) return;
  setUpGtag()("event", name, params);
}
