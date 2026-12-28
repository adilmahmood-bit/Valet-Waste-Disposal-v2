import type { MetadataRoute } from "next";
import { headers } from "next/headers";

import { cityPages } from "@/components/residential/cities";
import { workPhotos } from "@/components/residential/ourWorkPhotos";
import { livePostsFor } from "@/lib/blog";
import { trashDayUpdated } from "@/components/residential/holidayDates";
import { siteForHost, siteUrl, type Site } from "@/lib/sites";

// lastModified is the date each page's content last changed, not the build time (search engines
// ignore dates that change on every deploy). Bump a date here when you change that page's content.
const updated = {
  home: "2026-12-28",
  pricing: "2026-12-24",
  serviceArea: "2026-12-28",
  cities: "2026-12-28", // every city page
  northCounty: "2026-12-22",
  seniors: "2026-12-28",
  faq: "2026-12-28",
  partners: "2026-12-22",
  hosts: "2026-12-28",
  blogIndex: "2026-12-22",
  valetHome: "2026-11-20",
  privacy: "2026-12-22",
  about: "2026-12-24", // the /about and /contact pages on both sites
};
const day = (iso: string) => new Date(iso);

// Each domain lists only its own pages (see proxy.ts). The interactive /app screens are noindex.
// /app/features was taken out on 2026-11-23 (no page links to it).
function pages(site: Site): MetadataRoute.Sitemap {
  const SITE = siteUrl(site);
  const blog = [
    { url: `${SITE}/blog`, lastModified: day(updated.blogIndex), changeFrequency: "weekly" as const, priority: 0.6 },
    ...livePostsFor(site).map((p) => ({ url: `${SITE}/blog/${p.slug}`, lastModified: new Date(p.updated), changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
  const about = ["/about", "/contact"].map((path) => ({ url: `${SITE}${path}`, lastModified: day(updated.about), changeFrequency: "yearly" as const, priority: 0.4 }));
  if (site === "valet") {
    return [
      { url: SITE, lastModified: day(updated.valetHome), changeFrequency: "monthly", priority: 1 },
      ...blog,
      ...about,
      { url: `${SITE}/privacy`, lastModified: day(updated.privacy), changeFrequency: "yearly", priority: 0.2 },
    ];
  }
  return [
    // The home page lists its "Our work" photos so they show up in image search.
    { url: SITE, lastModified: day(updated.home), changeFrequency: "monthly", priority: 1, images: workPhotos.map((p) => `${SITE}${p.src}`) },
    ...(
      [
        ["/pricing", updated.pricing],
        ["/service-area", updated.serviceArea],
        ["/north-county", updated.northCounty],
        ["/seniors", updated.seniors],
        ["/faq", updated.faq],
        ["/partners", updated.partners],
      ] as const
    ).map(([path, date]) => ({
      url: `${SITE}/residential${path}`,
      lastModified: day(date),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    { url: `${SITE}/hosts`, lastModified: day(updated.hosts), changeFrequency: "monthly", priority: 0.6 },
    ...blog,
    ...about,
    // Trash day content: the "Updated" date the pages show, or the city pages' own date if that's later.
    ...["/trash-day", ...cityPages.map((c) => `/${c.slug}`)].map((path) => ({
      url: `${SITE}/residential${path}`,
      lastModified: new Date(path !== "/trash-day" && updated.cities > trashDayUpdated() ? updated.cities : trashDayUpdated()),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const h = await headers();
  return pages(siteForHost(h.get("x-forwarded-host") ?? h.get("host")));
}
