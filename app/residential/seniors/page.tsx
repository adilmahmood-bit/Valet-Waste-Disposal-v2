import type { Metadata } from "next";
import Link from "next/link";
import { IconUserCheck, IconUsers, IconKey, IconCalendarRepeat, IconShieldCheck } from "@tabler/icons-react";
import { residential, planById, money } from "@/config/residential";
import ZipCheck from "@/components/residential/ZipCheck";
import { SeniorsReview } from "@/components/residential/Reviews";
import StickyCta from "@/components/residential/StickyCta";
import JsonLd from "@/components/JsonLd";
import { SITE, residentialBusiness, businessRef, areaServed, offers, breadcrumbs, faqPage } from "@/components/residential/schema";
import { faqs, type Faq } from "@/components/residential/faq";

export const metadata: Metadata = {
  title: "Trash Can Valet for Seniors in San Diego",
  description:
    "Weekly trash can valet for older adults in San Diego and North County. We roll the cans to the curb and back. Family members can sign up for a parent.",
  alternates: { canonical: "/residential/seniors" },
};

const points: { icon: typeof IconUsers; title: string; text: string; wide?: boolean }[] = [
  {
    icon: IconCalendarRepeat,
    title: "Every week, on trash day",
    text: "The evening before pickup, we roll the cans to the curb. After the truck comes, we put them back.",
  },
  {
    icon: IconUserCheck,
    title: "Background-checked staff",
    text: "The person who comes to the home has passed a background check.",
  },
  {
    icon: IconShieldCheck,
    title: "Insured",
    text: "We carry general liability insurance for our waste services. Families, caregivers and advisors can ask us for the certificate.",
  },
  {
    icon: IconKey,
    title: "No one needs to be home",
    text: "Tell us where the cans are kept and add a gate code if there is one. Gate codes are stored encrypted.",
  },
  {
    icon: IconUsers,
    wide: true,
    title: "Family can set it up",
    text: "Sign up with your parent's address and your own phone number and email. We'll text you, not them, about billing and schedule changes.",
  },
];

// The first question is what families ask Google and AI assistants. The rest reuse the shared
// answers in faq.ts, so they stay the same everywhere.
const shared = ["Can I sign up for my parent?", "Do I need to be home?", "Can you handle a steep driveway or stairs?", "How much does a trash can valet service cost?"];
const seniorFaqs: Faq[] = [
  {
    q: "Who can take out trash cans for seniors in San Diego?",
    a: "Family, a neighbor or a weekly trash can valet. Doorstep Disposal takes the cans to the curb the evening before trash day and brings them back after pickup, every week, in San Diego and North County. Nobody needs to be home, and a family member can set it up and get the texts about billing.",
  },
  ...shared.map((q) => faqs.find((f) => f.q === q)).filter((f): f is Faq => Boolean(f)),
];

export default function SeniorsPage() {
  const { contact } = residential;
  const weekly = planById("weekly")!;
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            residentialBusiness(),
            {
              "@type": "Service",
              name: "Trash-to-curb service for seniors",
              serviceType: "Curbside trash can service",
              url: `${SITE}/residential/seniors`,
              description: "Weekly trash can valet for older adults: we take the cans to the curb and bring them back. Family members can sign up for a parent.",
              audience: { "@type": "PeopleAudience", audienceType: "Seniors and their families" },
              provider: businessRef(),
              areaServed: areaServed(),
              offers: offers(),
            },
            faqPage(seniorFaqs),
            breadcrumbs([{ name: "For Homes", path: "/" }, { name: "For seniors", path: "/residential/seniors" }]),
          ],
        }}
      />
      <section className="bg-res-navy text-white">
        <div className="max-w-4xl mx-auto px-4 pt-8 pb-10 md:py-16">
          {/* The small line is part of the h1 so the heading names the service and the city. */}
          <h1>
            <span className="block text-res-teal font-semibold text-xs md:text-sm uppercase tracking-[0.15em]">Trash can valet for seniors in San Diego</span>
            <span className="block mt-2 md:mt-3 text-[2rem] md:text-5xl font-bold leading-[1.15]">Help with trash cans, every week.</span>
          </h1>
          <p className="mt-3 md:mt-4 md:text-lg text-white/85 max-w-2xl">
            Full trash cans are heavy, and driveways can be steep. We take the cans to the curb the evening before trash day and bring
            them back after, so nobody has to.
          </p>
          <div className="mt-6 max-w-md">
            <p className="font-semibold text-sm md:text-base mb-2">Check the ZIP code</p>
            <ZipCheck dark />
            <p className="mt-3 text-sm text-white/75">
              <span className="font-semibold text-white">{money(weekly.basePrice)}/month</span> for up to {weekly.includedBins} cans. Month-to-month.
            </p>
          </div>
        </div>
      </section>

      <SeniorsReview />

      <section className="py-10 md:py-16">
        <div className="max-w-5xl mx-auto px-4 grid sm:grid-cols-2 gap-4 md:gap-6">
          {points.map((p) => (
            <div key={p.title} className={`lift rounded-2xl bg-res-mist p-5 md:p-6 ${p.wide ? "sm:col-span-2" : ""}`}>
              <p.icon size={28} className="text-res-teal-dark" aria-hidden="true" />
              <h2 className="mt-3 font-semibold text-lg">{p.title}</h2>
              <p className="mt-1 text-slate-700 leading-relaxed">{p.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="pb-10 md:pb-16">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-2xl md:text-3xl font-bold">Setting this up for a parent?</h2>
          <ol className="mt-4 space-y-3 text-slate-700 list-decimal list-inside leading-relaxed">
            <li>Check their ZIP code above.</li>
            <li>On the sign-up form, enter their address, trash day and where the cans are kept.</li>
            <li>Choose &quot;Senior household&quot; as the property type, and use your own name, mobile and email.</li>
            <li>{residential.payments.enabled ? "Save a card. We charge it only once we approve the property." : "We'll text you to set up billing before the first visit."}</li>
          </ol>
          <p className="mt-8 rounded-2xl bg-res-mist p-6 md:text-lg">
            Rather talk it through? Call or text us at{" "}
            <a href={`tel:${contact.phoneHref}`} className="font-semibold text-res-teal-dark whitespace-nowrap">{contact.phone}</a>.
          </p>
        </div>
      </section>

      <section className="pb-10 md:pb-16">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-2xl md:text-3xl font-bold">Questions families ask</h2>
          <dl className="mt-4 divide-y divide-slate-200">
            {seniorFaqs.map((f) => (
              <div key={f.q} className="py-4">
                <dt className="font-semibold">{f.q}</dt>
                <dd className="mt-1.5 text-slate-700">{f.a}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 text-sm text-slate-600">
            See <Link href="/residential/pricing" className="font-semibold text-res-teal-dark underline underline-offset-4">pricing</Link>,{" "}
            <Link href="/residential/north-county" className="font-semibold text-res-teal-dark underline underline-offset-4">North County cities</Link>,{" "}
            <Link href="/residential/trash-day" className="font-semibold text-res-teal-dark underline underline-offset-4">when trash day is</Link> or{" "}
            <Link href="/residential/faq" className="font-semibold text-res-teal-dark underline underline-offset-4">all questions</Link>.
          </p>
        </div>
      </section>

      <StickyCta />
    </>
  );
}
