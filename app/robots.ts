import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { siteForHost, siteUrl } from "@/lib/sites";

// Each domain points crawlers at its own sitemap.
export default async function robots(): Promise<MetadataRoute.Robots> {
  const h = await headers();
  const SITE = siteUrl(siteForHost(h.get("x-forwarded-host") ?? h.get("host")));
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin/", "/api/"] },
    sitemap: `${SITE}/sitemap.xml`,
  };
}
