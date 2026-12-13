"use client";

import { useEffect } from "react";

// WebMCP (webmachinelearning.github.io/webmcp, draft of 2026-12-10): tools a page offers to an AI
// assistant built into the visitor's browser. Browsers without it ignore all of this. In Chrome it is
// an origin trial, so it only runs for real visitors once each domain has a trial token.
//
// Rule for every tool here: public information or opening a page only. Nothing may submit a form, take a
// payment, or read customer data. The visitor always presses the button.
export type WebMcpTool = {
  name: string;
  title: string;
  description: string;
  inputSchema: object;
  annotations?: { readOnlyHint?: boolean };
  execute: (input: Record<string, unknown>) => Promise<string>;
};
type ModelContext = { registerTool?: (tool: WebMcpTool, options: { signal: AbortSignal }) => Promise<void> | void };

// `tools` must keep the same identity between renders (a module constant or useMemo).
export function useWebMcpTools(tools: WebMcpTool[]) {
  useEffect(() => {
    // Chrome 149 had it on navigator; the current draft has it on document.
    const context =
      (document as Document & { modelContext?: ModelContext }).modelContext ??
      (navigator as Navigator & { modelContext?: ModelContext }).modelContext;
    if (!context?.registerTool) return;
    const controller = new AbortController();
    for (const tool of tools) {
      // A browser with a different draft may refuse a tool; the page works the same without it.
      try {
        Promise.resolve(context.registerTool(tool, { signal: controller.signal })).catch(() => {});
      } catch {}
    }
    return () => controller.abort();
  }, [tools]);
}

export const noInput = { type: "object", properties: {}, additionalProperties: false };

// The same plain-text summary as /llms.txt (lib/llms.ts), so prices and areas always match the site.
export async function siteSummary() {
  const res = await fetch("/llms.txt");
  if (!res.ok) throw new Error("The service summary could not be loaded.");
  return res.text();
}
