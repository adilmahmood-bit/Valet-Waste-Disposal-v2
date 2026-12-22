import type { Metadata } from "next";
import Link from "next/link";
import { IconBuildingCommunity, IconFileCertificate, IconHeartHandshake, IconBuildingCottage } from "@tabler/icons-react";
import { residential } from "@/config/residential";
import { PARENT, breadcrumbs } from "@/components/residential/schema";
import JsonLd from "@/components/JsonLd";

export const metadata: Metadata = {
  title: "Partners: Property Managers, HOAs & Senior Care",
  description: "Trash can valet for property managers, HOAs and senior-care advisors in San Diego and North County. Insurance certificate and W-9 on request.",
  alternates: { canonical: "/residential/partners" },
};

const { contact, maxPropertiesPerSignup: max } = residential;
const mail = (subject: string, body: string) => `mailto:${contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

const groups = [
  {
    icon: IconBuildingCottage,
    title: "Property and rental managers",
    text: `Each property keeps its own trash day, access notes and photos, and one account shows them all. Sign up to ${max} online with one checkout. For more, we'll quote the portfolio.`,
    ask: mail("Quote for several properties", "Company:\nNumber of properties:\nAreas or ZIP codes:\nCans per property (about):\nBest number to reach you:\n"),
    label: "Ask for a portfolio quote",
  },
  {
    icon: IconBuildingCommunity,
    title: "HOAs and communities",
    text: "You can start with a few homes and add more later. Tell us how many are interested and any rules about when cans can be out.",
    ask: mail("Trash can valet for our HOA", "Community name and city:\nNumber of homes interested:\nTrash day:\nRules about cans:\nBest number to reach you:\n"),
    label: "Ask about your community",
  },
  {
    icon: IconHeartHandshake,
    title: "Senior-care advisors and families",
    text: "We take the cans out and bring them back, and nobody needs to be home. A family member or coordinator can be the contact for billing and schedule texts. We don't provide care or medical services.",
    ask: mail("Trash help for a client", "City or ZIP code:\nWho should we contact, and how:\n"),
    label: "Refer someone",
  },
];

export default function PartnersPage() {
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", ...breadcrumbs([{ name: "For Homes", path: "/" }, { name: "Partners", path: "/residential/partners" }]) }} />
      <section className="bg-res-navy text-white">
        <div className="max-w-4xl mx-auto px-4 pt-8 pb-10 md:py-16">
          <h1 className="text-[2rem] md:text-5xl font-bold leading-[1.15]">Trash day for the homes you look after</h1>
          <p className="mt-3 md:text-lg text-white/85 max-w-2xl">
            Weekly trash can valet for property managers, HOAs and senior-care advisors in San Diego and North County, with a photo when
            cans go out and when they&apos;re back.
          </p>
        </div>
      </section>

      <section className="py-10 md:py-16">
        <div className="max-w-6xl mx-auto px-4 grid gap-4 md:grid-cols-3 md:gap-6">
          {groups.map((g) => (
            <div key={g.title} className="flex flex-col rounded-2xl bg-res-mist p-5 md:p-6">
              <g.icon size={30} className="text-res-teal-dark" aria-hidden="true" />
              <h2 className="mt-3 text-lg font-semibold">{g.title}</h2>
              <p className="mt-1 flex-1 text-slate-700 leading-relaxed">{g.text}</p>
              <a href={g.ask} className="mt-4 font-semibold text-res-teal-dark underline underline-offset-4">{g.label}</a>
            </div>
          ))}
        </div>
      </section>

      <section className="pb-12 md:pb-16">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="flex items-center gap-2 text-2xl md:text-3xl font-bold">
            <IconFileCertificate size={30} className="shrink-0 text-res-teal-dark" aria-hidden="true" /> Vendor paperwork
          </h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-slate-700">
            <li>Doorstep Disposal is run by {PARENT} LLC, a California company. Contracts and paperwork carry that name.</li>
            <li>We carry general liability insurance. Ask for the certificate, and tell us if you need to be listed on it.</li>
            <li>We&apos;ll send a W-9 when you set us up as a vendor.</li>
            <li>Gate codes are stored encrypted. Only our office and the person servicing the property can see them.</li>
            <li>Our staff are background-checked.</li>
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href={mail("Vendor paperwork request", "Company:\nPlease send (insurance certificate, W-9):\nCertificate holder name and address, if needed:\n")} className="rounded-full bg-res-teal-dark px-6 py-3 font-semibold text-white hover:bg-res-navy">
              Request paperwork
            </a>
            <Link href="/residential/signup/full?multi=1" className="rounded-full border-2 border-res-navy px-6 py-3 font-semibold hover:bg-res-navy hover:text-white">
              Sign up to {max} properties
            </Link>
          </div>
          <p className="mt-6 text-slate-700">
            Or call or text us at <a href={`tel:${contact.phoneHref}`} className="font-semibold text-res-teal-dark whitespace-nowrap">{contact.phone}</a>.
          </p>
        </div>
      </section>
    </>
  );
}
