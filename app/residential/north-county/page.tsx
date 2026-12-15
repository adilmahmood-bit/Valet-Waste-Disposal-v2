import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { IconCheck, IconBuildingCottage } from "@tabler/icons-react";
import { residential, planById, advertisedPrice, money, promoOn } from "@/config/residential";
import { SITE, residentialBusiness, faqPage, breadcrumbs } from "@/components/residential/schema";
import { faqs, type Faq } from "@/components/residential/faq";
import { northCountyPlaces, northCountyNames } from "@/components/residential/northCounty";
import { trashCollectors } from "@/components/residential/trashDay";
import ZipCheck from "@/components/residential/ZipCheck";
import StickyCta from "@/components/residential/StickyCta";
import JsonLd from "@/components/JsonLd";

// One page for "trash can valet / curb service in North County San Diego". The city pages cover each
// city; this page answers the region-wide question directly and links to them. Same claims rules as
// cities.ts: no competitor names, no unverifiable claims, prices only from config.

const title = "Trash Can Valet North County San Diego | Doorstep Disposal";
const description =
  "Trash can valet in North County San Diego: Oceanside, Carlsbad, Encinitas, Vista, San Marcos, Escondido and more. Cans to the curb and back, every week.";
const image = { url: "/residential/og/carlsbad.jpg", width: 1200, height: 630, alt: "Trash can valet in North County San Diego" };

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/residential/north-county" },
  openGraph: { title, description, url: "/residential/north-county", siteName: "Doorstep Disposal", locale: "en_US", type: "website", images: [image] },
  twitter: { card: "summary_large_image", title, description, images: [image] },
};

const whoUsesIt: { text: string; href?: string }[] = [
  { text: "Families with long driveways and three or more cans" },
  { text: "HOA homeowners who want cans back out of view after pickup" },
  { text: "Seniors, and families setting it up for a parent", href: "/residential/seniors" },
  { text: "Airbnb and Vrbo hosts in Oceanside, Encinitas and Cardiff", href: "/hosts" },
  { text: "People who travel and don't want cans left at the street" },
];

const shared = (q: string) => faqs.find((f) => f.q === q);

function northCountyFaqs(): Faq[] {
  const weekly = planById("weekly")!;
  const oneTime = planById("one_time")!;
  const price = promoOn(weekly)
    ? `${money(advertisedPrice(weekly))} a month for up to ${weekly.includedBins} cans with code ${residential.promo.label} (regularly ${money(weekly.basePrice)})`
    : `${money(weekly.basePrice)} a month for up to ${weekly.includedBins} cans`;
  return [
    {
      q: "Is there a trash can curb service in North County San Diego?",
      a: `Yes. Doorstep Disposal takes your trash, recycling and green waste cans to the curb the evening before trash day and brings them back after pickup, every week, in ${northCountyNames()}.`,
    },
    {
      q: "How much does it cost in North County?",
      a: `The same as everywhere we serve: ${price}. Extra cans are ${money(weekly.extraBinPrice)} each per month. A one-time round trip is ${money(oneTime.basePrice)}.`,
    },
    {
      q: "How do I know if you serve my street?",
      a: "Enter your ZIP code at the top of this page. If we're not on your street yet, join the waitlist and we'll let you know.",
    },
    shared("Do I need to be home?"),
    {
      q: "Do you work with Airbnb and Vrbo hosts in North County?",
      a: "Yes. Guests don't need to know your trash day, and you get a photo when the cans go out and when they're back. Hosts with more than one property can add each one.",
    },
    shared("What happens on holiday weeks?"),
  ].filter((f): f is Faq => Boolean(f));
}

export default function NorthCountyPage() {
  const { contact } = residential;
  const weekly = planById("weekly")!;
  const ncFaqs = northCountyFaqs();

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebPage", name: "Trash can valet in North County San Diego", url: `${SITE}/residential/north-county` },
      {
        "@type": "Service",
        name: "Trash can valet in North County San Diego",
        serviceType: "Curbside trash can service",
        url: `${SITE}/residential/north-county`,
        areaServed: northCountyPlaces.map((p) => ({ "@type": "City", name: `${p.name}, CA` })),
        provider: residentialBusiness(),
      },
      faqPage(ncFaqs),
      breadcrumbs([
        { name: "For Homes", path: "/" },
        { name: "Service area", path: "/residential/service-area" },
        { name: "North County", path: "/residential/north-county" },
      ]),
    ],
  };

  return (
    <>
      <JsonLd data={jsonLd} />

      <section className="relative overflow-hidden bg-res-navy text-white">
        <Image
          src="/residential/cities/carlsbad.jpg"
          alt="Carlsbad, in North County San Diego"
          fill
          priority
          sizes="100vw"
          className="object-cover"
          style={{ objectPosition: "50% 45%" }}
        />
        <div className="absolute inset-0 bg-res-navy/75 md:bg-res-navy/60" aria-hidden="true" />
        {/* Dark text shadow keeps the copy readable over the photo. */}
        <div className="relative max-w-4xl mx-auto px-4 pt-8 pb-10 md:py-20 text-shadow-md text-shadow-black/80">
          <nav aria-label="Breadcrumb" className="text-xs text-white/60">
            <Link href="/" className="hover:text-white">For Homes</Link> ›{" "}
            <Link href="/residential/service-area" className="hover:text-white">Service area</Link> › <span className="text-white/80">North County</span>
          </nav>
          <h1 className="mt-3 text-[2rem] md:text-5xl font-bold leading-[1.15]">Trash can valet in North County San Diego</h1>
          <p className="mt-2 text-[#7FDDE6] font-semibold">Trash cans to the curb and back, every week</p>
          <p className="mt-3 md:mt-4 md:text-lg text-white/85 max-w-2xl">
            The evening before trash day, we roll your trash, recycling and green waste cans to the curb. After pickup, we bring them back. We do this
            every week in Oceanside, Carlsbad, Encinitas, Vista, San Marcos, Escondido and the rest of North County.
          </p>
          <div className="mt-6 max-w-md">
            <p className="font-semibold text-sm md:text-base mb-2">Check your ZIP</p>
            <div className="text-shadow-none">
              <ZipCheck dark />
            </div>
            <p className="mt-3 text-sm text-white/75">
              <span className="font-semibold text-white">{money(promoOn(weekly) ? advertisedPrice(weekly) : weekly.basePrice)}/month</span> for up to{" "}
              {weekly.includedBins} cans{promoOn(weekly) && <> with code {residential.promo.label}</>}. Month-to-month.
            </p>
            <Link
              href="/residential/pricing"
              className="text-shadow-none mt-4 block w-full sm:inline-block sm:w-auto rounded-full border-2 border-white/70 px-6 py-3 text-center font-semibold text-white hover:border-res-teal hover:text-res-teal"
            >
              See plans and pricing
            </Link>
          </div>
        </div>
      </section>

      <section className="py-10 md:py-16">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-2xl md:text-3xl font-bold">North County cities we serve</h2>
          <p className="mt-3 text-slate-700 leading-relaxed">
            From Oceanside down the coast to Del Mar, and inland to Vista, San Marcos, Escondido and Poway. Tap a city for its trash day, hauler and
            neighborhoods.
          </p>
          <ul className="mt-6 grid sm:grid-cols-2 md:grid-cols-3 gap-3">
            {northCountyPlaces.map((p) => {
              const collector = p.collectorKey ? trashCollectors[p.collectorKey] : undefined;
              return (
                <li key={p.name} className="rounded-xl border border-slate-200 p-4">
                  {p.slug ? (
                    <Link href={`/residential/${p.slug}`} className="font-semibold hover:text-res-teal-dark">
                      {p.name} <span className="text-res-teal-dark">→</span>
                    </Link>
                  ) : (
                    <span className="font-semibold">{p.name}</span>
                  )}
                  <p className="mt-1 text-sm text-slate-600">ZIP {p.zips.join(", ")}</p>
                  {collector && <p className="text-sm text-slate-600">Trash pickup: {collector.name}</p>}
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-sm text-slate-600">
            Not sure of your trash day? Use our{" "}
            <Link href="/residential/trash-day" className="font-semibold text-res-teal-dark underline underline-offset-4">trash day finder</Link>. Once you
            sign up, we track it for you, holiday weeks included.
          </p>
        </div>
      </section>

      <section className="pb-10 md:pb-16">
        <div className="max-w-3xl mx-auto px-4 grid sm:grid-cols-2 gap-8">
          <div>
            <h2 className="text-xl md:text-2xl font-bold">How it works</h2>
            <ul className="mt-3 space-y-2 text-slate-700">
              {[
                "The evening before trash day, we roll your cans to the curb.",
                "After the truck comes, we bring them back to your side yard or garage.",
                "We snap a photo when your cans go out and when they're back.",
                "On holiday weeks, if your pickup moves a day, we move with it.",
              ].map((t) => (
                <li key={t} className="flex gap-2">
                  <IconCheck size={18} className="mt-1 text-res-teal-dark shrink-0" aria-hidden="true" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-xl md:text-2xl font-bold">Who uses it in North County</h2>
            <ul className="mt-3 space-y-2 text-slate-700">
              {whoUsesIt.map((w) => (
                <li key={w.text} className="flex gap-2">
                  <IconCheck size={18} className="mt-1 text-res-teal-dark shrink-0" aria-hidden="true" />
                  {w.href ? (
                    <Link href={w.href} className="underline underline-offset-4 hover:text-res-teal-dark">{w.text}</Link>
                  ) : (
                    w.text
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="max-w-3xl mx-auto px-4">
          <Link href="/hosts" className="mt-8 flex items-start gap-3 rounded-2xl bg-res-mist p-5 hover:ring-2 hover:ring-res-teal">
            <IconBuildingCottage size={28} className="text-res-teal-dark shrink-0" aria-hidden="true" />
            <span>
              <span className="block font-semibold">Run a short-term rental in North County?</span>
              <span className="block text-sm text-slate-700">Airbnb, Vrbo or booked direct, guests don&apos;t need to know your trash day. See how it works for hosts →</span>
            </span>
          </Link>
        </div>
      </section>

      <section>
        <div className="max-w-3xl mx-auto px-4">
          <div className="rounded-2xl bg-res-mist p-6 md:p-8">
            <h2 className="text-xl md:text-2xl font-bold">Rather not worry about trash day?</h2>
            <p className="mt-2 text-slate-700">
              We track your trash day, holiday weeks included, and roll your cans to the curb the evening before and back after pickup.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href="/residential/signup" className="rounded-full bg-res-teal-dark px-6 py-3 font-semibold text-white hover:bg-res-navy">Get started</Link>
              <Link href="/residential/pricing" className="rounded-full border-2 border-res-navy px-6 py-3 font-semibold hover:bg-res-navy hover:text-white">See plans and pricing</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="py-10 md:py-16">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-2xl md:text-3xl font-bold">North County questions</h2>
          <dl className="mt-4 divide-y divide-slate-200">
            {ncFaqs.map((f) => (
              <div key={f.q} className="py-4">
                <dt className="font-semibold">{f.q}</dt>
                <dd className="mt-1.5 text-slate-700">{f.a}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4">
            <Link href="/residential/faq" className="font-semibold text-res-teal-dark underline underline-offset-4">All questions</Link>
            <span className="text-slate-400"> · </span>
            <Link href="/residential/service-area" className="font-semibold text-res-teal-dark underline underline-offset-4">All areas we serve</Link>
          </p>

          <p className="mt-10 text-center md:text-lg text-slate-700">
            Questions? Call or text us at{" "}
            <a href={`tel:${contact.phoneHref}`} className="font-semibold text-res-teal-dark whitespace-nowrap">{contact.phone}</a>.
          </p>
        </div>
      </section>

      <StickyCta />
    </>
  );
}
