// Blog posts. This list feeds both blog indexes, the sitemaps and llms.txt. Newest first within each audience.
// Each site has its own blog at /blog:
//   "apartments" posts: valetwastedisposal.com, page at app/(valet)/blog/<slug>/page.tsx
//   "homes" posts:      yourdoorstepdisposal.com, page at app/residential/blog/<slug>/page.tsx
//                       (proxy.ts serves them at /blog/<slug> on that domain)

import { VALET, DOORSTEP, type Site } from "./sites";

// Used by the customer portal, admin and email code for links: all on the Doorstep site.
export const SITE = DOORSTEP;

export type Post = {
  slug: string;
  title: string; // the H1 and the title on the blog list
  seoTitle?: string; // the browser tab / Google result title, under 60 characters; falls back to title
  description: string; // under 160 characters
  published: string; // ISO date
  updated: string; // ISO date
  image: { src: string; alt: string; width: number; height: number };
  readMinutes: number;
  // "apartments": property managers (Valet Waste Disposal). "homes": homeowners and short-term
  // rental hosts (Doorstep Disposal).
  audience: "apartments" | "homes";
  // Archived posts are left out of the blog list, sitemap and llms.txt, and their page returns 404.
  // The page file stays so the post can come back by removing this flag.
  archived?: boolean;
};

export const posts: Post[] = [
  {
    slug: "airbnb-vrbo-trash-day-san-diego",
    title: "How Airbnb and Vrbo Hosts in San Diego Handle Trash Day (2026 Guide)",
    seoTitle: "Airbnb & Vrbo Trash Day in San Diego: Host Guide 2026",
    description:
      "Who rolls the cans out at a San Diego vacation rental: Airbnb and Vrbo rules, city STR trash requirements, and the four ways hosts cover trash day.",
    published: "2026-12-05",
    updated: "2026-12-05",
    image: {
      src: "/residential-hero-bins.jpg",
      alt: "Blue recycling, gray trash and green organics carts lined up at the curb",
      width: 1200,
      height: 637,
    },
    readMinutes: 6,
    audience: "homes",
  },
  {
    slug: "what-is-valet-trash",
    title: "What Is Valet Trash? How It Works and How to Set It Up in 2027",
    seoTitle: "What Is Valet Trash? How It Works & Setup in 2027",
    description:
      "Valet trash is doorstep trash pickup for apartments. How it works, why managers and residents want it, and how to set it up at your community in 2027.",
    published: "2026-12-03",
    updated: "2026-12-03",
    image: {
      src: "/hero-building.jpg",
      alt: "Mid-rise apartment community in San Diego",
      width: 1728,
      height: 972,
    },
    readMinutes: 7,
    audience: "apartments",
  },
  {
    slug: "is-valet-trash-worth-it",
    title: "Is Valet Trash Worth It? What San Diego Apartments Spend in 2026 Without It",
    seoTitle: "Is Valet Trash Worth It? San Diego Apartment Costs 2026",
    description:
      "What San Diego apartments spend without valet trash: porter time, contamination fines and extra pickups, plus a calculator for your property.",
    published: "2026-11-17",
    updated: "2026-11-23",
    image: {
      src: "/blog/porter-time/dumpster-lid-cannot-close.jpg",
      alt: "Trash bags and an open shoe box piled above the rim of an apartment dumpster so the lid can't close",
      width: 1600,
      height: 424,
    },
    readMinutes: 7,
    audience: "apartments",
  },
  {
    slug: "how-to-get-rid-of-a-mattress-san-diego",
    title: "Free Bulky Item and Mattress Drop-Off and Pickup Guide for San Diego Residents (2026)",
    seoTitle: "Bulky Item & Mattress Drop-Off and Pickup in San Diego (2026)",
    description:
      "Free mattress drop-off at Miramar Landfill, which cities pick up mattresses for free, and what other haulers charge across San Diego County.",
    published: "2026-11-23",
    updated: "2026-12-01",
    image: {
      // Photo sent by Adil 2026-11-23.
      src: "/blog/bulky/bulky-items-at-curb.webp",
      alt: "A box spring, dresser, flat-screen TV, microwave, leather armchair and small TV set out at the curb for bulky item pickup",
      width: 1921,
      height: 1081,
    },
    readMinutes: 5,
    audience: "homes",
  },
  {
    slug: "when-to-put-trash-cans-out-san-diego",
    archived: true, // Archived by Adil 2026-11-23.
    title: "When Can You Put Trash Cans Out in San Diego? Set-Out and Bring-In Rules by City",
    seoTitle: "When to Put Trash Cans Out in San Diego: Rules by City",
    description:
      "What time trash cans need to be at the curb, when they have to come back in, and where to place them in San Diego, Oceanside, Carlsbad and EDCO cities.",
    published: "2026-11-23",
    updated: "2026-11-23",
    image: {
      src: "/residential-hero-ranch.jpg",
      alt: "Gray, blue and green trash cans at the curb in front of a white Spanish-style house",
      width: 1792,
      height: 1008,
    },
    readMinutes: 5,
    audience: "homes",
  },
  {
    slug: "airbnb-checkout-rules-trash",
    title: "Airbnb's New Checkout Rules (Nov 2026): Can Hosts Still Ask Guests to Take Out the Trash?",
    seoTitle: "Airbnb's New Rules Nov 2026: Who Takes Out the Trash?",
    description:
      "Airbnb's house rules policy for bookings from Nov. 20, 2026 bars asking guests to take trash offsite. What it means for San Diego hosts on trash day.",
    published: "2026-11-23",
    updated: "2026-12-01",
    image: {
      src: "/residential-hosts-bungalow.jpg",
      alt: "Trash cans at the curb in front of a beach rental with surfboards by the garage",
      width: 1792,
      height: 1008,
    },
    readMinutes: 5,
    audience: "homes",
  },
];

// Posts that are live on the site (not archived).
export const livePosts = posts.filter((p) => !p.archived);
export const isLive = (slug: string) => livePosts.some((p) => p.slug === slug);

export const postSiteKey = (p: Post): Site => (p.audience === "homes" ? "doorstep" : "valet");
// The site (domain) a post lives on.
export const postSite = (p: Post) => (p.audience === "homes" ? DOORSTEP : VALET);
export const livePostsFor = (site: Site) => livePosts.filter((p) => postSiteKey(p) === site);

export const postUrl = (slug: string) => {
  const p = posts.find((x) => x.slug === slug);
  return `${p ? postSite(p) : DOORSTEP}/blog/${slug}`;
};

// "2026-11-17" -> "November 17, 2026"
export const formatPostDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" });
