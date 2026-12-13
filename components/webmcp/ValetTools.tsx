"use client";

import { noInput, siteSummary, useWebMcpTools, type WebMcpTool } from "./useWebMcpTools";

// Valet Waste Disposal's WebMCP tools. The homepage quote form adds its own (request_valet_trash_quote),
// which an assistant can fill in but only the visitor can send.
const tools: WebMcpTool[] = [
  {
    name: "get_service_info",
    title: "Service information",
    description:
      "Get what Valet Waste Disposal does (nightly doorstep valet trash for San Diego County apartment communities), with how pricing works, service area, common questions and contact details.",
    inputSchema: noInput,
    annotations: { readOnlyHint: true },
    execute: siteSummary,
  },
  {
    name: "open_quote_form",
    title: "Open the quote form",
    description: "Take the visitor to the form for a free dumpster pad walk and per-door quote. It doesn't send anything: the visitor fills in and submits the form.",
    inputSchema: noInput,
    execute: async () => {
      const form = document.getElementById("contact");
      if (form) form.scrollIntoView();
      // Leave the page only after this answer has been returned to the assistant.
      else setTimeout(() => location.assign("/#contact"), 100);
      return "Showing the quote form. The visitor needs to fill in and submit it.";
    },
  },
];

export default function ValetTools() {
  useWebMcpTools(tools);
  return null;
}
