// Plain JavaScript on purpose: Hostinger's build servers can't run Next's native
// compiler (older glibc), and the WASM fallback can't load a TypeScript config.

import { fileURLToPath } from "node:url";

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Inline each page's CSS in the HTML instead of separate stylesheet requests: they were blocking the
  // first render (~0.5s on mobile, PageSpeed 2026-12-03). Tailwind keeps the CSS small, and most
  // visitors are first-time visitors from search. Experimental in Next 16; drop it if a build misbehaves.
  experimental: { inlineCss: true },
  // Leave out Next's polyfills for browsers it no longer supports (PageSpeed "Legacy JavaScript").
  // Builds use webpack; `next dev` uses Turbopack, which needs the empty entry and keeps the originals.
  turbopack: {},
  webpack(config, { webpack }) {
    const ours = fileURLToPath(new URL("./lib/client/polyfill.js", import.meta.url));
    config.plugins.push(new webpack.NormalModuleReplacementPlugin(/polyfills[\\/]polyfill-module$/, ours));
    return config;
  },
  // AVIF first (about 20-30% smaller than WebP), WebP for older browsers. Resized copies are cached for
  // 31 days: to replace a photo, give the new file a new name, or visitors keep seeing the old one.
  // Allowed image qualities (required since Next 16). 50 is for photos under a heavy overlay, like the
  // Valet and Doorstep heroes, where lower quality isn't visible.
  images: { formats: ["image/avif", "image/webp"], minimumCacheTTL: 2678400, qualities: [50, 75] },
  // The app demo moved from /demo to /app; keep old shared links working.
  // The nightly report is a plain HTML file with a fixed name, so browsers would
  // otherwise keep showing an old copy after an update. Make them re-check it.
  async headers() {
    return [
      { source: "/app/nightly-report.html", headers: [{ key: "Cache-Control", value: "no-cache" }] },
      // AI crawlers read /llms.txt directly; keep it out of search results so it
      // doesn't compete with the real pages.
      { source: "/llms.txt", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
      { source: "/index.md", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
      // Homepage (both domains): point agents at the plain-text summary and the Markdown version (RFC 8288).
      // The same URL serves HTML or Markdown depending on the Accept header, so caches must key on it.
      {
        source: "/",
        headers: [
          { key: "Link", value: '</llms.txt>; rel="describedby"; type="text/plain", </index.md>; rel="alternate"; type="text/markdown"' },
          { key: "Vary", value: "Accept" },
        ],
      },
      // Logos have fixed names, so cache them for 30 days (not a year) in case one is replaced.
      { source: "/logo/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }] },
      // HSTS: browsers always use HTTPS for this host (one year). No includeSubDomains, so
      // subdomains (mail etc.) aren't affected.
      { source: "/:path*", headers: [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] },
    ];
  },
  async redirects() {
    return [
      // One canonical host: www.yourdoorstepdisposal.com/... -> yourdoorstepdisposal.com/...
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.yourdoorstepdisposal.com" }],
        destination: "https://yourdoorstepdisposal.com/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.valetwastedisposal.com" }],
        destination: "https://valetwastedisposal.com/:path*",
        permanent: true,
      },
      // /demo is the Valet app demo; send it straight to the Valet domain.
      { source: "/demo", destination: "https://valetwastedisposal.com/app", permanent: true },
      { source: "/demo/:path*", destination: "https://valetwastedisposal.com/app/:path*", permanent: true },
      // The hosts page moved to a shorter URL on 2026-11-03 (it is on yourdoorstepdisposal.com).
      { source: "/residential/hosts", destination: "https://yourdoorstepdisposal.com/hosts", permanent: true },
      { source: "/hosts/demo", destination: "/hosts/portal", permanent: true },
    ];
  },
};

export default nextConfig;
