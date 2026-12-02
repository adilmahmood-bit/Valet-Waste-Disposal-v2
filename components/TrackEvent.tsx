"use client";

import { useEffect } from "react";

// Sends one Google Analytics 4 event when the page it sits on is shown (for example, a finished sign-up).
// Does nothing when GA isn't loaded (local dev, admin pages).
export default function TrackEvent({ name }: { name: string }) {
  useEffect(() => {
    const w = window as unknown as { gtag?: (...a: unknown[]) => void };
    w.gtag?.("event", name);
  }, [name]);
  return null;
}
