import type { MetadataRoute } from "next";
import { headers } from "next/headers";

import { cityPages } from "@/components/residential/cities";
import { livePostsFor } from "@/lib/blog";
import { trashDayUpdated } from "@/components/residential/holidayDates";
import { siteForHost, siteUrl, type Site } from "@/lib/sites";

// lastModified is the build (deploy) time, so search engines recrawl after each release.
const lastModified = new Date();

// Each domain lists only its own pages (see proxy.ts). The interactive /app screens are noindex.
// /app/features was taken out on 2026-11-23 (no page links to it).
function pages(site: Site): MetadataRoute.Sitemap {
  const SITE = siteUrl(site);
  const blog = [
    { url: `${SITE}/blog`, lastModified, changeFrequency: "weekly" as const, priority: 0.6 },
    ...livePostsFor(site).map((p) => ({ url: `${SITE}/blog/${p.slug}`, lastModified: new Date(p.updated), changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
  if (site === "valet") {
    return [
      { url: SITE, lastModified, changeFrequency: "monthly", priority: 1 },
      ...blog,
      { url: `${SITE}/privacy`, lastModified, changeFrequency: "yearly", priority: 0.2 },
    ];
  }
  return [
    { url: SITE, lastModified, changeFrequency: "monthly", priority: 1 },
    ...["/pricing", "/service-area", "/seniors", "/faq"].map((path) => ({
      url: `${SITE}/residential${path}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    { url: `${SITE}/hosts`, lastModified, changeFrequency: "monthly", priority: 0.6 },
    ...blog,
    // Trash day content: the same "Updated" date the pages show.
    ...["/trash-day", ...cityPages.map((c) => `/${c.slug}`)].map((path) => ({
      url: `${SITE}/residential${path}`,
      lastModified: new Date(trashDayUpdated()),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const h = await headers();
  return pages(siteForHost(h.get("x-forwarded-host") ?? h.get("host")));
}
