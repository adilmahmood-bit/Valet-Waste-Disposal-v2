import type { Metadata } from "next";
import Link from "next/link";
import { residential } from "@/config/residential";
import ZipCheck from "@/components/residential/ZipCheck";
import { faqs } from "@/components/residential/faq";
import JsonLd from "@/components/JsonLd";
import { faqPage, breadcrumbs } from "@/components/residential/schema";

export const metadata: Metadata = {
  title: "Trash Can Valet FAQ & Service Area",
  description: "Answers about our trash-to-curb service and the San Diego and North County ZIP codes we serve: gate codes, holiday weeks, rain, travel and cancelling.",
  alternates: { canonical: "/residential/faq" },
};

export default function FaqPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12 md:py-16">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [faqPage(faqs), breadcrumbs([{ name: "For Homes", path: "/" }, { name: "FAQ & Service Area", path: "/residential/faq" }])],
        }}
      />
      <h1 className="text-4xl font-bold">Trash-to-curb service: questions, answers and service area</h1>
      {/* Same ZIP list and checker as /residential/service-area. */}
      <section id="service-area" className="mt-8 rounded-2xl bg-res-mist p-6 scroll-mt-6">
        <h2 className="text-2xl font-bold">Do we serve your street?</h2>
        <p className="mt-2 text-slate-700">Enter your ZIP code or city. If we&apos;re not there yet, join the waitlist and we&apos;ll let you know.</p>
        <div className="mt-5">
          <ZipCheck />
        </div>
        <h3 className="mt-8 font-semibold text-lg">ZIP codes we serve today</h3>
        <ul className="mt-3 flex flex-wrap gap-2">
          {residential.serviceZips.map((z) => (
            <li key={z} className="rounded-full bg-white px-3 py-1 text-sm font-medium">{z}</li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-slate-600">
          Across San Diego and North County.{" "}
          <Link href="/residential/service-area" className="font-semibold text-res-teal-dark hover:underline">See areas by city</Link>
        </p>
      </section>
      <h2 className="mt-12 text-2xl font-bold">Questions and answers</h2>
      <div className="mt-4 divide-y divide-slate-200">
        {faqs.map((f) => (
          <div key={f.q} className="py-5">
            <h3 className="font-semibold text-lg">{f.q}</h3>
            <p className="mt-2 text-slate-700 leading-relaxed">{f.a}</p>
            {f.link && (
              <Link href={f.link.href} className="mt-2 inline-block font-semibold text-res-teal-dark hover:underline">
                {f.link.label} →
              </Link>
            )}
          </div>
        ))}
      </div>
      <p className="mt-10 rounded-2xl bg-res-mist p-6 text-lg">
        Something else? Call or text us at{" "}
        <a href={`tel:${residential.contact.phoneHref}`} className="font-semibold text-res-teal-dark whitespace-nowrap">{residential.contact.phone}</a>.
      </p>
    </div>
  );
}
