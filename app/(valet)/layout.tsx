import type { Metadata } from "next";
import Nav from "@/components/Nav";
import ValetTools from "@/components/webmcp/ValetTools";
import { VALET } from "@/lib/sites";

// Valet Waste Disposal pages (valetwastedisposal.com): home, apartment blog, privacy notice.
export const metadata: Metadata = { metadataBase: new URL(VALET) };

export default function ValetLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Nav />
      {children}
      <ValetTools />
    </>
  );
}
