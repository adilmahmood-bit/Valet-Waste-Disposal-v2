import { headers } from "next/headers";
import { siteForHost, siteUrl } from "@/lib/sites";

// robots.txt for both domains, each pointing at its own sitemap. A route instead of app/robots.ts
// because Next's robots helper can't write the Content-Signal line (contentsignals.org): search
// engines and AI assistants may use our pages to answer questions, but not to train models.
export async function GET() {
  const h = await headers();
  const SITE = siteUrl(siteForHost(h.get("x-forwarded-host") ?? h.get("host")));
  const body = `User-Agent: *
Content-Signal: search=yes, ai-input=yes, ai-train=no
Allow: /
Disallow: /admin/
Disallow: /api/

Sitemap: ${SITE}/sitemap.xml
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
