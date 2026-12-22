import type { Metadata } from "next";
import Link from "next/link";
import { residential, planById, money } from "@/config/residential";
import PlanCards from "@/components/residential/PlanCards";
import JsonLd from "@/components/JsonLd";
import { SITE, residentialBusiness, offers, breadcrumbs } from "@/components/residential/schema";

export const metadata: Metadata = {
  title: "Trash Can Valet Pricing",
  description: `Trash-to-curb service from ${money(planById("annual")!.basePrice)}/month. Month-to-month or annual, or a one-time round trip for ${money(planById("one_time")!.basePrice)}. San Diego and North County.`,
  alternates: { canonical: "/residential/pricing" },
};

export default function PricingPage() {
  const { contact } = residential;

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
      <p className="mt-3 text-center text-slate-600 max-w-xl mx-auto">Weekly service month-to-month or with an annual agreement, or a single visit.</p>

      <div className="mt-12">
        {/* The plan names are h3s; this keeps headings in order (h1, h2, h3) for screen readers and search. */}
        <h2 className="sr-only">Plans</h2>
        <PlanCards asterisk />
        <p className="mt-5 text-center text-sm text-slate-600">
          * {residential.multiPropertyDiscount.note} Call or text us at{" "}
          <a href={`tel:${contact.phoneHref}`} className="font-semibold text-res-teal-dark whitespace-nowrap">{contact.phone}</a>.
        </p>
      </div>

      <section className="mt-10 max-w-2xl mx-auto rounded-2xl bg-res-mist p-6 text-center">
        <h2 className="text-xl font-bold">Several homes or rentals?</h2>
        <p className="mt-2 text-slate-700">
          <Link href="/residential/signup/full?multi=1" className="font-semibold text-res-teal-dark underline underline-offset-4">
            Sign up to {residential.maxPropertiesPerSignup} properties with one checkout
          </Link>
          . For more, call or text us at{" "}
          <a href={`tel:${contact.phoneHref}`} className="font-semibold text-res-teal-dark whitespace-nowrap">{contact.phone}</a>, or see{" "}
          <Link href="/hosts" className="font-semibold text-res-teal-dark underline underline-offset-4">Airbnb hosts</Link>.
        </p>
      </section>

      <div className="mt-6 max-w-2xl mx-auto space-y-2 text-center text-sm text-slate-600">
        <p>Trash can cleaning, bulky items and junk removal are not part of this service.</p>
      </div>
    </div>
  );
}
