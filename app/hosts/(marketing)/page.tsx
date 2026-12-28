import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { IconDeviceMobile } from "@tabler/icons-react";
import { residential, planById, money } from "@/config/residential";
import ZipCheck from "@/components/residential/ZipCheck";
import Reviews from "@/components/residential/Reviews";
import PhotoProof from "@/components/residential/PhotoProof";
import StickyCta from "@/components/residential/StickyCta";
import { cityPages } from "@/components/residential/cities";
import { isLive } from "@/lib/blog";
import { reliableFaq } from "@/components/residential/faq";
import JsonLd from "@/components/JsonLd";
import { SITE, businessRef, residentialBusiness, offers, faqPage, breadcrumbs } from "@/components/residential/schema";

// Aimed at short-term rental property managers and hosts. The title and description keep "Airbnb" and
// "Vrbo" because that is what they search for: "Airbnb trash service San Diego".
// The price in the description comes from config, so it changes when the plans do.
const weeklyPlan = planById("weekly")!;
export const metadata: Metadata = {
  // Written out in full: the layout's title template only applies to pages below it.
  title: { absolute: "Short-Term Rental & Airbnb Trash Service San Diego | Doorstep Disposal" },
  description:
    "Airbnb and Vrbo trash service for San Diego short-term rental managers and hosts. Bins to the curb before trash day and back after, with a photo each visit. " +
    `From ${money(weeklyPlan.basePrice)}/month.`,
  alternates: { canonical: "/hosts" },
  openGraph: {
    siteName: "Doorstep Disposal",
    locale: "en_US",
    type: "website",
    images: [{ url: "/residential-hosts-bungalow.jpg", width: 1792, height: 1008, alt: "Trash cans at the curb in front of a beach rental with surfboards by the garage" }],
  },
};

const steps = [
  { title: "Sign up each property", text: "Tell us the address, trash day, where the cans are kept and any gate code. Add up to 4 properties in one sign-up." },
  { title: "Cans out the evening before", text: "We roll the cans to the curb the evening before pickup, whoever is staying." },
  { title: "Cans back after pickup", text: "After the truck comes, the cans go back to their spot. You get a GPS-logged photo of each step." },
];

const link = "font-semibold text-res-teal-dark underline underline-offset-4";

type Plan = NonNullable<ReturnType<typeof planById>>;

// What property managers ask us before they sign up. Shown on the page and in the FAQ structured data.
// `a` is the plain text (structured data); `node`, when set, is what the page shows instead.
function hostFaqs(weekly: Plan, annual: Plan): { q: string; a: string; node?: React.ReactNode }[] {
  const { multiPropertyDiscount: discount, maxPropertiesPerSignup: max, contact } = residential;
  const contactLink = <Link href="/contact" className={link}>Contact us</Link>;
  return [
    {
      q: "Do you offer discounts for multiple properties?",
      a: `With ${discount.minProperties} or more properties, you may qualify for an additional discount. Contact us with the locations and number of properties and we'll put together a quote.`,
      node: <>With {discount.minProperties} or more properties, you may qualify for an additional discount. {contactLink} with the locations and number of properties and we&apos;ll put together a quote.</>,
    },
    {
      q: "What services do you provide?",
      a: "Every week we take the cans to the curb the evening before pickup and bring them back after, with a photo each time. Trash can cleaning is available as an add-on.",
    },
    {
      q: "Do you clean trash cans?",
      a: `Yes, as a monthly or quarterly add-on to our weekly service. Call or text us at ${contact.phone} for a quote.`,
    },
    reliableFaq,
    {
      q: "Are you insured?",
      a: "Yes. We carry general liability insurance and can send you the certificate. Our staff are background-checked.",
    },
    {
      q: "How much does Airbnb trash service cost in San Diego?",
      a: `From ${money(weekly.basePrice)} a month per property for up to ${weekly.includedBins} cans on a month-to-month plan, or ${money(annual.basePrice)} on an annual agreement. Extra cans are ${money(weekly.extraBinPrice)} each per month.`,
    },
    {
      q: "How do I know the cans went out and came back?",
      a: "Every visit is logged by GPS, with a photo when your trash cans go out and when they're back. You can see them anytime in your online account.",
    },
    {
      q: "Can I manage several properties in one account?",
      a: `Yes. Add up to ${max} properties in one sign-up, with one checkout. Each keeps its own trash day and notes. For more than ${max}, contact us.`,
    },
    {
      q: "Do my guests have to do anything?",
      a: "No. They don't need to know your trash day. We come every week, whoever is staying, for Airbnb, Vrbo and direct bookings.",
    },
    {
      q: "What about gate codes and holidays?",
      a: "Add a gate code when you sign up. It's stored encrypted, and only our office and the person servicing your property can see it. On holiday weeks we follow your city's collection schedule.",
    },
  ];
}

export default function HostsPage() {
  const weekly = planById("weekly")!;
  const faqs = hostFaqs(weekly, planById("annual")!);
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            residentialBusiness(),
            {
              "@type": "Service",
              name: "Airbnb and Vrbo trash service in San Diego",
              serviceType: "Curbside trash can service for short-term rentals",
              url: `${SITE}/hosts`,
              description: "Weekly trash can valet for short-term rentals in San Diego and North County: cans to the curb the evening before pickup and back after, with GPS and photo logs.",
              audience: { "@type": "BusinessAudience", audienceType: "Short-term rental hosts and property managers" },
              provider: businessRef(),
              offers: offers(),
            },
            faqPage(faqs),
            breadcrumbs([{ name: "For Homes", path: "/" }, { name: "Short-term rentals", path: "/hosts" }]),
          ],
        }}
      />
      <section className="relative overflow-hidden bg-res-navy text-white">
        <Image src="/residential-hosts-bungalow.jpg" alt="Trash, recycling and green waste cans at the curb in front of a beach rental home" fill loading="eager" fetchPriority="high" quality={50} sizes="100vw" className="object-cover object-[50%_60%]" />
        <div className="absolute inset-0 bg-res-navy/60" aria-hidden="true" />
        {/* Dark text shadow keeps the copy readable over the photo. */}
        <div className="relative max-w-4xl mx-auto px-4 pt-8 pb-10 md:py-24 text-shadow-md text-shadow-black/80">
          {/* The small line is part of the h1 so the heading names the service and the city. */}
          <h1>
            <span className="block text-[#7FDDE6] font-semibold text-xs md:text-sm uppercase tracking-[0.15em]">Short-term rental trash service in San Diego</span>
            <span className="block mt-2 md:mt-3 text-[2rem] md:text-5xl font-bold leading-[1.15]">Trash day, handled between guests.</span>
          </h1>
          <p className="mt-3 md:mt-4 md:text-lg text-white/85 max-w-2xl">
            Weekly trash can valet for Airbnb, Vrbo and direct-booking property managers and hosts. From {money(weekly.basePrice)} a month per property.
          </p>
          <p className="mt-3 font-bold md:text-lg text-[#7FDDE6]">{residential.multiPropertyDiscount.note}</p>
          <div className="mt-6 md:mt-8 max-w-md text-shadow-none">
            <ZipCheck dark />
          </div>
          <Link
            href="/hosts/portal"
            className="mt-4 inline-flex items-center gap-2 rounded-full border-2 border-res-teal-dark bg-res-teal-dark px-5 py-2.5 text-sm font-semibold text-shadow-none hover:border-res-teal hover:bg-res-teal"
          >
            <IconDeviceMobile size={18} aria-hidden="true" /> See the host portal
          </Link>
        </div>
      </section>

      <Reviews page="str" />

      <section className="bg-slate-50 py-10 md:py-16">
        <div className="max-w-5xl mx-auto px-4">
          <h2 className="text-2xl md:text-3xl font-bold text-center">How it works</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-3 md:gap-6">
            {steps.map((s, i) => (
              <li key={s.title} className="lift rounded-2xl border border-slate-200 bg-white p-5 md:p-6">
                <p className="text-sm font-semibold text-res-teal-dark">Step {i + 1}</p>
                <h3 className="mt-1 font-semibold text-lg">{s.title}</h3>
                <p className="mt-1 text-slate-700">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <PhotoProof />

      <section className="py-10 md:py-16">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-2xl md:text-3xl font-bold text-center">Questions from property managers</h2>
          <div className="mt-4 md:mt-8 divide-y divide-slate-200">
            {faqs.map((f) => (
              <details key={f.q} className="group py-4">
                <summary className="flex cursor-pointer list-none justify-between gap-4 font-semibold md:text-lg [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span className="text-xl leading-none text-res-teal-dark transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <p className="mt-2 leading-relaxed text-slate-700">{f.node ?? f.a}</p>
              </details>
            ))}
          </div>
          <p className="mt-5 text-center">
            <Link href="/residential/faq" className={link}>More questions and answers</Link>
          </p>
        </div>
      </section>

      <section className="pb-12 md:pb-16">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h2 className="text-2xl font-bold">Popular rental areas</h2>
          <ul className="mt-4 flex flex-wrap justify-center gap-2">
            {cityPages.filter((c) => c.strHeavy).map((c) => (
              <li key={c.slug}>
                <Link href={`/residential/${c.slug}`} className="inline-block rounded-full bg-res-mist px-4 py-2 text-sm font-medium hover:bg-res-teal-dark hover:text-white">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
          <h2 className="mt-10 text-2xl font-bold">Good to know for hosts</h2>
          <ul className="mt-4 space-y-2">
            {isLive("airbnb-checkout-rules-trash") && <li><Link href="/blog/airbnb-checkout-rules-trash" className={link}>Airbnb checkout rules for trash</Link></li>}
            {isLive("airbnb-vrbo-trash-day-san-diego") && <li><Link href="/blog/airbnb-vrbo-trash-day-san-diego" className={link}>Who handles trash day at a San Diego rental</Link></li>}
            <li><Link href="/residential/trash-day" className={link}>San Diego trash day and holiday schedule</Link></li>
            <li><Link href="/residential/partners" className={link}>For property managers and HOAs</Link></li>
          </ul>
        </div>
      </section>

      <StickyCta />
    </>
  );
}
