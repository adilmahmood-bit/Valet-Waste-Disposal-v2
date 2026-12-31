// The two websites this one app serves. proxy.ts picks which pages each domain shows.
//   valetwastedisposal.com   -> Valet Waste Disposal: apartment valet trash (/, apartment blog posts, /app demo)
//   yourdoorstepdisposal.com -> Doorstep Disposal: homes and short-term rentals (residential pages at /, /hosts,
//                               home and STR blog posts, customer sign-in, admin)

export const VALET = "https://valetwastedisposal.com";
export const DOORSTEP = "https://yourdoorstepdisposal.com";

export type Site = "valet" | "doorstep";

// Any host that isn't Valet's (localhost, Hostinger preview URLs) gets the Doorstep site,
// which is what yourdoorstepdisposal.com showed before the split.
// For a local preview of the Valet site, open http://valet.localhost:3000.
export function siteForHost(host: string | null | undefined): Site {
  const name = (host ?? "").split(",")[0].trim().split(":")[0].toLowerCase();
  return ["valetwastedisposal.com", "www.valetwastedisposal.com", "valet.localhost"].includes(name) ? "valet" : "doorstep";
}

export const siteUrl = (site: Site) => (site === "valet" ? VALET : DOORSTEP);

// Set by proxy.ts on Adil's and Adnan's own browsers; analytics leave out any browser that has it (lib/client/gtag.ts).
export const SKIP_COOKIE = "skip_analytics";
