import type { Metadata } from "next";
import Link from "next/link";
import { IconSparkles, IconStairs, IconTrash } from "@tabler/icons-react";
import { residential, planById, money } from "@/config/residential";
import PlanCards from "@/components/residential/PlanCards";
import JsonLd from "@/components/JsonLd";
import { SITE, residentialBusiness, offers, breadcrumbs } from "@/components/residential/schema";

export const metadata: Metadata = {
  title: "Trash Can Valet Pricing",
  description: `Trash-to-curb service from ${money(planById("annual")!.basePrice)}/month. Month-to-month or a 12-month agreement. San Diego and North County.`,
  alternates: { canonical: "/residential/pricing" },
};

// Things we do on top of the weekly plan (section asked for by Adnan, 2026-12-23).
const weekly = planById("weekly")!;
const extras = [
  { icon: IconSparkles, title: "Trash can cleaning", text: "Add cleaning for your cans to your weekly service.", price: "Ask for a quote" },
  { icon: IconTrash, title: "Extra cans", text: `Plans cover up to ${weekly.includedBins} cans. Add more if you need them.`, price: `${money(weekly.extraBinPrice)} per can, per month` },
  { icon: IconStairs, title: "Hard-to-reach cans", text: "Steep driveway, stairs or a long walk to the curb.", price: "Custom price" },
];

export default function PricingPage() {
  const { contact, multiPropertyDiscount: discount } = residential;

  return (
    <div className="max-w-6xl mx-auto px-4 py-12 md:py-16">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Service",
              name: "Doorstep Disposal Trash-to-Curb Service",
              serviceType: "Curbside trash can service",
              url: `${SITE}/residential/pricing`,
              provider: residentialBusiness(),
              offers: offers(),
            },
            breadcrumbs([{ name: "For Homes", path: "/" }, { name: "Pricing", path: "/residential/pricing" }]),
          ],
        }}
      />
      <h1 className="text-4xl font-bold text-center">Trash can valet pricing in San Diego</h1>
      <p className="mt-3 text-center text-slate-600 max-w-xl mx-auto">Weekly service month-to-month or with an annual agreement.</p>

      {/* Above the prices (Adnan, 2026-12-24): some competitors charge a setup fee per property. */}
      <div className="mt-8 mx-auto w-fit max-w-full rounded-3xl bg-[#40D6DC] px-5 py-3 md:px-8 text-center text-res-navy shadow-md">
        <p className="text-sm md:text-lg font-bold">No setup or onboarding cost per property. No hidden fees.</p>
        <p className="text-sm md:text-base font-medium">Save $10 to $25 per property</p>
      </div>

      <div className="mt-10">
        {/* The plan names are h3s; this keeps headings in order (h1, h2, h3) for screen readers and search. */}
        <h2 className="sr-only">Plans</h2>
        <PlanCards />
      </div>

      <section className="lift mt-8 max-w-4xl mx-auto rounded-2xl bg-res-navy p-6 md:p-10 text-center text-white">
        <h2 className="text-2xl md:text-4xl font-bold leading-tight">{discount.minProperties} or more properties?</h2>
        <p className="mt-2 text-lg md:text-2xl font-bold text-[#7FDDE6]">You may qualify for an additional discount.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/contact" className="rounded-full border-2 border-res-teal-dark bg-res-teal-dark px-6 py-3 font-semibold hover:border-res-teal hover:bg-res-teal">Contact us for a quote</Link>
          <a href={`tel:${contact.phoneHref}`} className="rounded-full border-2 border-res-teal-dark bg-res-teal-dark px-6 py-3 font-semibold hover:border-res-teal hover:bg-res-teal">Call {contact.phone}</a>
        </div>
      </section>

      <section className="lift mt-6 max-w-4xl mx-auto rounded-2xl bg-res-mist p-6 text-center">
        <h2 className="text-xl font-bold">Several homes or rentals?</h2>
        <p className="mt-2 text-slate-700">
          <Link href="/residential/signup/full?multi=1" className="font-semibold text-res-teal-dark underline underline-offset-4">
            Sign up to {residential.maxPropertiesPerSignup} properties with one checkout
          </Link>
          , or see our <Link href="/hosts" className="font-semibold text-res-teal-dark underline underline-offset-4">short-term rental service</Link>.
        </p>
      </section>

      <section className="mt-14 md:mt-20 max-w-5xl mx-auto">
        <h2 className="text-2xl md:text-3xl font-bold text-center">Additional services</h2>
        <ul className="mt-6 md:mt-8 grid gap-4 md:grid-cols-3 md:gap-6">
          {extras.map((x) => (
            <li key={x.title} className="lift flex flex-col rounded-2xl border border-slate-200 p-5 md:p-6">
              <x.icon size={30} className="text-res-teal-dark" aria-hidden="true" />
              <h3 className="mt-3 text-lg font-semibold">{x.title}</h3>
              <p className="mt-1 flex-1 text-slate-700">{x.text}</p>
              <p className="mt-3 font-semibold text-res-teal-dark">{x.price}</p>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-center text-slate-700">
          <Link href="/contact" className="font-semibold text-res-teal-dark underline underline-offset-4">Ask about additional services</Link>
        </p>
        <p className="mt-3 text-center text-sm text-slate-600">We don&apos;t offer bulky item pickup or junk removal.</p>
      </section>
    </div>
  );
}
