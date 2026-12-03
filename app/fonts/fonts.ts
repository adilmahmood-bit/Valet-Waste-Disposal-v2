import localFont from "next/font/local";

// Self-hosted copies of the Google fonts (latin subset), so builds never download from
// Google. Hostinger's build server sometimes gets an unusable response from Google Fonts,
// which fails the whole build. All four are licensed under the SIL Open Font License.

// Libre Franklin and DM Sans are set on <html> for every page but only used on the Valet pages and the
// blog, so they aren't preloaded on Doorstep pages. Next preloads every font declared in an imported
// module, so each site's fonts live in their own file: Poppins (Doorstep) is in ./poppins.ts.
export const libreFranklin = localFont({
  preload: false,
  variable: "--font-libre-franklin",
  src: "./libre-franklin-normal-500-800.woff2",
  weight: "500 800",
});

export const dmSans = localFont({
  preload: false,
  variable: "--font-dm-sans",
  src: "./dm-sans-normal-300-700.woff2",
  weight: "300 700",
});
