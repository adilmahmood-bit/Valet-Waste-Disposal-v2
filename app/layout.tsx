import type { Metadata } from "next";
import Analytics from "@/components/Analytics";
import { DOORSTEP } from "@/lib/sites";
import { playfair, libreFranklin, dmSans } from "./fonts/fonts";
import "./globals.css";

// The Valet nav lives in app/(valet)/layout.tsx; Doorstep pages have their own header.
export const metadata: Metadata = {
  // Doorstep by default; the Valet pages in app/(valet) set their own.
  metadataBase: new URL(DOORSTEP),
  title: "Valet Waste Disposal | San Diego County",
  description: "Owner-operated valet trash service in San Diego County for apartment property managers.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${playfair.variable} ${dmSans.variable} ${libreFranklin.variable}`}>
      <body>
        <main>{children}</main>
        <Analytics />
      </body>
    </html>
  );
}
