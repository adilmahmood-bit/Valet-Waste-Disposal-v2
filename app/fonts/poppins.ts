import localFont from "next/font/local";

// Poppins: the Doorstep Disposal pages, customer account and admin. Its own module so the Valet pages
// (which import ./fonts.ts through the root layout) don't preload it. Self-hosted, SIL Open Font License.
export const poppins = localFont({
  src: [
    { path: "./poppins-normal-400.woff2", weight: "400" },
    { path: "./poppins-normal-500.woff2", weight: "500" },
    { path: "./poppins-normal-600.woff2", weight: "600" },
    { path: "./poppins-normal-700.woff2", weight: "700" },
  ],
});
