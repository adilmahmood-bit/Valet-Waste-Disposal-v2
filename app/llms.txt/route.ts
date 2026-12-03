import { headers } from "next/headers";
import { siteForHost } from "@/lib/sites";
import { siteMarkdown } from "@/lib/llms";

// /llms.txt: a plain-text summary of this domain's site for AI assistants and crawlers (llmstxt.org).
// Each domain gets its own (lib/llms.ts).
export async function GET() {
  const h = await headers();
  const site = siteForHost(h.get("x-forwarded-host") ?? h.get("host"));
  return new Response(siteMarkdown(site), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
