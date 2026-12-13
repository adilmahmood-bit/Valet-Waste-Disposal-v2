"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { noInput, siteSummary, useWebMcpTools, type WebMcpTool } from "./useWebMcpTools";

const SIGNUP = "/residential/signup";

// Doorstep Disposal's WebMCP tools. The trash day finder form adds its own (find_trash_day).
export default function DoorstepTools() {
  const router = useRouter();
  const tools = useMemo<WebMcpTool[]>(
    () => [
      {
        name: "get_service_info",
        title: "Service information",
        description:
          "Get what Doorstep Disposal does (trash cans rolled to the curb and back for San Diego and North County homes and short-term rentals), with current prices, service area, common questions and contact details.",
        inputSchema: noInput,
        annotations: { readOnlyHint: true },
        execute: siteSummary,
      },
      {
        name: "check_service_area",
        title: "Check service area",
        description: "Check whether Doorstep Disposal's trash can valet service covers a ZIP code or city in San Diego County.",
        inputSchema: {
          type: "object",
          properties: { place: { type: "string", description: "A 5-digit ZIP code, or a city or neighborhood name" } },
          required: ["place"],
          additionalProperties: false,
        },
        annotations: { readOnlyHint: true },
        execute: async ({ place }) => {
          // Loaded only when asked, so the city list doesn't slow the page down.
          const { checkPlace } = await import("@/components/residential/servedPlaces");
          const result = checkPlace(String(place ?? ""));
          if (result.kind === "invalid") return "Give a 5-digit ZIP code or a city name.";
          if (result.kind === "unknown") return `"${result.text}" is not a place we serve, or it wasn't recognized. Try the 5-digit ZIP code.`;
          if (result.kind === "city") return `Yes, Doorstep Disposal serves ${result.match.name}.`;
          return result.served
            ? `Yes, Doorstep Disposal serves ${result.zip}.`
            : `No, Doorstep Disposal doesn't serve ${result.zip} yet. The visitor can join the waitlist from the ZIP check on this site.`;
        },
      },
      {
        name: "open_signup_page",
        title: "Open the sign-up page",
        description: "Open the sign-up page for the visitor, with their ZIP code filled in if given. It doesn't sign them up: the visitor fills in and submits the form.",
        inputSchema: {
          type: "object",
          properties: { zip: { type: "string", pattern: "^\\d{5}$", description: "The visitor's 5-digit ZIP code" } },
          additionalProperties: false,
        },
        execute: async ({ zip }) => {
          // Don't reload the form if the visitor is already filling it in.
          if (location.pathname.startsWith(SIGNUP)) return "The sign-up page is already open. The visitor needs to complete it.";
          router.push(/^\d{5}$/.test(String(zip ?? "")) ? `${SIGNUP}?zip=${zip}` : SIGNUP);
          return "Opening the sign-up page. The visitor needs to fill in and submit the form.";
        },
      },
    ],
    [router],
  );
  useWebMcpTools(tools);
  return null;
}
