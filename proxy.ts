import { NextResponse, type NextRequest } from "next/server";
import { posts } from "@/lib/blog";
import { VALET, DOORSTEP, SKIP_COOKIE, siteForHost } from "@/lib/sites";

// One app, two websites. The domain a visitor came in on decides what they see.
//
// valetwastedisposal.com (apartments): /, /blog (apartment posts), /app demo, /about, /contact, /privacy.
//   Anything for homes or hosts is sent to yourdoorstepdisposal.com.
// yourdoorstepdisposal.com (homes and short-term rentals): the residential home page at /,
//   /app and /portal (short links to the /hosts/portal STR demo),
//   /residential/*, /hosts, /blog (home and STR posts), /account, /r, /admin.
//   /residential itself redirects to /. Apartment pages are sent to valetwastedisposal.com.
// Both: /api (forms, webhooks), /about, /contact and /privacy (a different page on each site), /llms.txt, sitemap and robots, static files.

const homesSlugs = new Set(posts.filter((p) => p.audience === "homes").map((p) => p.slug));
const apartmentSlugs = new Set(posts.filter((p) => p.audience === "apartments").map((p) => p.slug));

// Paths that belong only to the Doorstep site.
const DOORSTEP_PREFIXES = ["/residential", "/hosts", "/account", "/r", "/admin"];
// Paths that belong only to the Valet site.
const VALET_PREFIXES = ["/app"];

const under = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

function moved(req: NextRequest, base: string, path: string) {
  return NextResponse.redirect(new URL(`${path}${req.nextUrl.search}`, base), 301);
}

// Keeps our own visits out of the analytics. ?analytics=off on either site marks that browser (each domain has
// its own cookie), ?analytics=on unmarks it, and opening the admin while signed in marks it again.
// Set here and not in the page because Safari deletes anything a page saves after 7 days without a visit.
function markOwnBrowser(req: NextRequest, res: NextResponse) {
  const choice = req.nextUrl.searchParams.get("analytics");
  const signedIn = under(req.nextUrl.pathname, "/admin") && req.cookies.has("vwd_admin");
  if (choice === "on") res.cookies.delete(SKIP_COOKIE);
  else if (choice === "off" || signedIn) res.cookies.set(SKIP_COOKIE, "1", { path: "/", sameSite: "lax", maxAge: 400 * 86_400 });
  return res;
}

export function proxy(req: NextRequest) {
  return markOwnBrowser(req, route(req));
}

function route(req: NextRequest) {
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  const site = siteForHost(host);
  const path = req.nextUrl.pathname;
  const blogSlug = path.startsWith("/blog/") ? path.slice("/blog/".length).replace(/\/$/, "") : null;

  // Agents that ask for Markdown get this domain's homepage as Markdown (app/index.md, lib/llms.ts).
  if (path === "/" && (req.headers.get("accept") ?? "").includes("text/markdown")) {
    return NextResponse.rewrite(new URL("/index.md", req.url));
  }

  if (site === "valet") {
    // Doorstep pages live on the other domain. /residential was the home page there.
    if (path === "/residential" || path === "/residential/") return moved(req, DOORSTEP, "/");
    if (under(path, "/residential/blog")) return moved(req, DOORSTEP, path.replace("/residential/blog", "/blog"));
    if (DOORSTEP_PREFIXES.some((p) => under(path, p))) return moved(req, DOORSTEP, path);
    if (blogSlug && homesSlugs.has(blogSlug)) return moved(req, DOORSTEP, path);
    return NextResponse.next();
  }

  // Doorstep
  if (path === "/") return NextResponse.rewrite(new URL(`/residential${req.nextUrl.search}`, req.url));
  if (path === "/residential" || path === "/residential/") return moved(req, DOORSTEP, "/");
  // The Doorstep blog's pages live under app/residential/blog but are shown at /blog.
  if (under(path, "/residential/blog")) return moved(req, DOORSTEP, path.replace("/residential/blog", "/blog"));
  if (path === "/blog" || path === "/blog/") return NextResponse.rewrite(new URL("/residential/blog", req.url));
  // Each site has its own privacy notice at /privacy; Doorstep's lives under app/residential.
  if (path === "/privacy" || path === "/privacy/") return NextResponse.rewrite(new URL("/residential/privacy", req.url));
  // Same for /about and /contact.
  if (path === "/about" || path === "/contact") return NextResponse.rewrite(new URL(`/residential${path}${req.nextUrl.search}`, req.url));
  if (blogSlug && homesSlugs.has(blogSlug)) return NextResponse.rewrite(new URL(`/residential/blog/${blogSlug}`, req.url));
  if (blogSlug && apartmentSlugs.has(blogSlug)) return moved(req, VALET, path);
  // Short links to the STR host portal demo. Temporary redirects so they can be repointed later.
  // (/app/<page> still goes to the Valet apartment demo below.)
  if (path === "/app" || path === "/app/") return NextResponse.redirect(new URL(`/hosts/portal${req.nextUrl.search}`, req.url), 307);
  if (under(path, "/portal")) return NextResponse.redirect(new URL(`/hosts${path}${req.nextUrl.search}`, req.url), 307);
  if (VALET_PREFIXES.some((p) => under(path, p))) return moved(req, VALET, path);
  return NextResponse.next();
}

export const config = {
  // Skip API routes, Next's own files and anything with a file extension (images, PDFs, the
  // nightly report HTML, robots.txt, sitemap.xml, llms.txt).
  matcher: ["/((?!api/|_next/|.*\\.[a-zA-Z0-9]+$).*)"],
};
