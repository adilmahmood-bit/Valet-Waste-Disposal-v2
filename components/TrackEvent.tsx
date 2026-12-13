"use client";

import { useEffect } from "react";
import { trackEvent } from "@/lib/client/gtag";

// Sends one Google Analytics 4 event when the page it sits on is shown (for example, a finished sign-up).
export default function TrackEvent({ name }: { name: string }) {
  useEffect(() => trackEvent(name), [name]);
  return null;
}
