import type { Metadata } from "next";
import ValetHome, { homeFaqs } from "@/components/valet/Home";
import Footer from "@/components/Footer";
import JsonLd from "@/components/JsonLd";
import { VALET, DOORSTEP } from "@/lib/sites";
import { BUSINESS_ID } from "@/components/residential/schema";

// Leads with "valet trash", the phrase property managers search for.
export const metadata: Metadata = {
  title: { absolute: "Valet Trash for San Diego Apartments | Valet Waste Disposal" },
  description:
    "Nightly doorstep valet trash for San Diego County apartment communities, with photo-verified reports, recycling checks and a clean trash pad every morning.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Valet Trash Service for San Diego Apartments",
    description: "Nightly doorstep trash pickup for San Diego County apartment communities, with photo-verified reports.",
    url: "/",
    siteName: "Valet Waste Disposal",
    locale: "en_US",
    type: "website",
    images: [{ url: "/hero-building.jpg", width: 1728, height: 972, alt: "Mid-rise apartment building in downtown San Diego" }],
  },
  twitter: { card: "summary_large_image" },
};

const SITE = VALET;

// Valet Waste Disposal's Google Business Profile ("Valet Waste Disposal - San Diego", knowledge graph
// ID /g/11p79m17s0), from the share link Adil sent 2026-12-03. Tells Google the site and the
// profile are the same business. Doorstep Disposal's profile is in components/residential/schema.ts.
const GOOGLE_PROFILE = "https://www.google.com/search?kgmid=/g/11p79m17s0";
const GOOGLE_SHARE = "https://share.google/65kLqEDc9SqsZ2sBX";

// Site name and business details for search engines; Google uses these for the site name and sitelinks.
const siteJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": `${SITE}/#website`, name: "Valet Waste Disposal", url: SITE, publisher: { "@id": `${SITE}/#org` } },
    {
      "@type": "Organization",
      "@id": `${SITE}/#org`,
      name: "Valet Waste Disposal",
      url: SITE,
      logo: `${SITE}/logo/vwd-logo-navy.png`,
      telephone: "+1-619-324-8875",
      email: "contact@valetwastedisposal.com",
      areaServed: "San Diego County, CA",
      sameAs: [GOOGLE_PROFILE, GOOGLE_SHARE],
      // The residential and short-term rental brand, on its own site.
      subOrganization: { "@id": BUSINESS_ID, name: "Doorstep Disposal", url: DOORSTEP },
    },
    {
      "@type": "Service",
      name: "Valet trash service",
      serviceType: "Valet trash",
      description: "Nightly doorstep trash pickup for apartment communities, with photo-verified service reports.",
      provider: { "@id": `${SITE}/#org` },
      areaServed: { "@type": "AdministrativeArea", name: "San Diego County, CA" },
      url: SITE,
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE}/#faq`,
      mainEntity: homeFaqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ],
};

export default function Home() {
  return (
    <>
      <JsonLd data={siteJsonLd} />
      <ValetHome />
      <Footer />
    </>
  );
}
