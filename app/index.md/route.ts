import { headers } from "next/headers";
import { siteForHost } from "@/lib/sites";
import { siteMarkdown } from "@/lib/llms";

// /index.md: the homepage as Markdown, for agents. proxy.ts also serves it at / when a request asks
// for text/markdown (Accept header), and the homepage advertises it in a Link header (next.config.mjs).
export async function GET() {
  const h = await headers();
  const site = siteForHost(h.get("x-forwarded-host") ?? h.get("host"));
  return new Response(siteMarkdown(site), {
    // Never cached: the CDN must not store this and hand it to browsers asking for the HTML homepage.
    headers: { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": "private, no-store", Vary: "Accept, Host" },
  });
}
