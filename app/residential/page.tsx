import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { IconCamera, IconHome, IconPlaneDeparture, IconHeartHandshake, IconBuildingCottage, IconPhone, IconMessage, IconCheck, IconUser } from "@tabler/icons-react";
import { residential, planById, advertisedPrice, money, promoLine, promoOn } from "@/config/residential";
import { SITE, residentialBusiness, businessRef, areaServed, offers, faqPage } from "@/components/residential/schema";
import JsonLd from "@/components/JsonLd";
import StickyCta from "@/components/residential/StickyCta";
import { cityPages } from "@/components/residential/cities";
import ZipCheck from "@/components/residential/ZipCheck";
import PlanCards from "@/components/residential/PlanCards";
import Reviews from "@/components/residential/Reviews";
import OurWork from "@/components/residential/OurWork";
import { faqs } from "@/components/residential/faq";

// Step colors match the "Nightly Routine" steps on the multifamily home page.
const steps = [
  { color: "#1B4F72", when: "Once", title: "Sign up", text: "Pick your plan and tell us your trash day and where your trash cans live." },
  { color: "#2C7FB8", when: "Evening before pickup", title: "Cans out", text: "We roll your trash, recycling and green waste cans to the curb." },
  { color: "#C9622B", when: "After pickup", title: "Cans back", text: "We bring them back to their spot. Your curb stays clear." },
];

const audiences = [
  { icon: IconBuildingCottage, title: "Airbnb & Vrbo hosts", text: "Short-term rental guests don't need to know your trash day.", href: "/hosts" },
  { icon: IconHome, title: "Busy families", text: "One less chore on a busy weeknight." },
  { icon: IconHeartHandshake, title: "Seniors", text: "Or anyone who finds heavy trash cans hard to move.", href: "/residential/seniors" },
  { icon: IconPlaneDeparture, title: "Travelers", text: "Your trash cans still go out while you're away." },
];

const trust = ["Background-checked staff", "Locally owned in San Diego", "Follows your city's holiday schedule"];

// Sections are compact on phones (most visitors arrive from a door knock or a post) and open up on desktop.
const section = "py-10 md:py-20";
const heading = "text-2xl md:text-3xl font-bold text-center";

// Served at yourdoorstepdisposal.com/ (proxy.ts); /residential redirects there.
// Title and description use what San Diego searchers type: "trash valet", "trash can valet", "bin valet", "bins".
// The price in the description comes from config, so it changes when the plans do.
const weeklyPlan = planById("weekly")!;
export const metadata: Metadata = {
  title: { absolute: "Trash Valet San Diego: Trash Can & Bin Valet | Doorstep Disposal" },
  description:
    "Weekly trash valet in San Diego and North County. We roll your trash, recycling and green waste bins to the curb and back. " +
    `From ${money(advertisedPrice(weeklyPlan))}/month${promoOn(weeklyPlan) ? ` with code ${residential.promo.label}` : ""}.`,
  alternates: { canonical: "/" },
};

// What Google and AI tools read about this page: the business, the service, where, and for how much.
function serviceJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      // The site name Google shows above results ("Doorstep Disposal" instead of the bare domain).
      // Only on the home page, as Google asks.
      {
        "@type": "WebSite",
        "@id": `${SITE}/#website`,
        name: "Doorstep Disposal",
        alternateName: ["Doorstep Disposal Trash Can Valet", "yourdoorstepdisposal.com"],
        url: `${SITE}/`,
        publisher: businessRef(),
      },
      residentialBusiness(),
      {
        "@type": "Service",
        name: "Doorstep Disposal Trash Can Valet",
        serviceType: "Curbside trash can service",
        url: SITE,
        description: "We take trash, recycling and green waste cans to the curb the evening before pickup and bring them back after.",
        provider: businessRef(),
        areaServed: areaServed(),
        offers: offers(),
      },
      faqPage(faqs.slice(0, 4)), // only the four questions shown on this page
    ],
  };
}

export default function ResidentialHome() {
  const { contact } = residential;
  const weekly = planById("weekly")!;
  return (
    <>
      <JsonLd data={serviceJsonLd()} />
      <section className="relative overflow-hidden bg-res-navy text-white">
        <Image src="/residential-hero-ranch.jpg" alt="Gray, blue and green trash cans at the curb in front of a white Spanish-style house" fill loading="eager" fetchPriority="high" quality={50} sizes="100vw" className="object-cover object-[50%_60%]" />
        {/* Darker on phones, where the text covers more of the photo. */}
        <div className="absolute inset-0 bg-res-navy/75 md:bg-res-navy/60" aria-hidden="true" />
        <div className="relative max-w-6xl mx-auto px-4 pt-8 pb-10 md:py-20 grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
          {/* Dark text shadow keeps the copy readable over the photo. */}
          <div className="text-shadow-md text-shadow-black/80">
            {/* The small line is part of the h1 so the heading says "trash valet in San Diego". */}
            <h1>
              <span className="block text-[#7FDDE6] font-semibold text-xs md:text-sm uppercase tracking-[0.15em]">Trash valet in San Diego</span>
              <span className="block mt-2 md:mt-3 text-[2rem] md:text-5xl font-bold leading-[1.15]">Your trash bins to the curb and back. Every week.</span>
            </h1>
            <p className="mt-3 md:mt-4 md:text-lg text-white/85">
              We roll your trash, recycling and green waste bins out the evening before pickup, then bring them back after.
            </p>
            <div className="mt-6 max-w-md">
              <p className="font-semibold text-sm md:text-base mb-2">Check if we serve your street</p>
              <div className="text-shadow-none">
                <ZipCheck dark />
              </div>
              <p className="mt-3 text-sm text-white/75">
                From <s className="text-white/60">{money(weekly.basePrice)}</s>{" "}
                <span className="font-semibold text-white">{money(advertisedPrice(weekly))}/month</span> for up to {weekly.includedBins} cans with code {residential.promo.label}.
              </p>
              <Link
                href="/residential/pricing"
                className="text-shadow-none mt-4 block w-full sm:inline-block sm:w-auto rounded-full border-2 border-white/70 px-6 py-3 text-center font-semibold text-white hover:border-res-teal hover:text-res-teal"
              >
                See plans and pricing
              </Link>
            </div>
            <ul className="mt-6 space-y-1.5 text-sm text-white/85 md:hidden">
              {trust.map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <IconCheck size={16} className="text-res-teal shrink-0" aria-hidden="true" />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          {/* Price card: desktop only. On phones the price sits under the ZIP check and in Plans below. */}
          <div className="hidden md:block rounded-3xl bg-res-navy/80 border border-white/10 p-8">
            <p className="text-sm text-white/70">{weekly.name}</p>
            <p className="mt-1 flex items-baseline gap-2">
              <s className="text-2xl font-semibold text-white/50">{money(weekly.basePrice)}</s>
              <span className="text-5xl font-bold">{money(advertisedPrice(weekly))}</span>
              <span className="text-xl font-medium text-white/70">/ month</span>
            </p>
            <p className="mt-2 text-white/80">Up to {weekly.includedBins} cans. Month-to-month.</p>
            <p className="mt-3 rounded-lg bg-[#C9622B]/90 px-3 py-2 text-sm font-semibold">{promoLine(weekly)}</p>
            <ul className="mt-6 space-y-3 text-white/90">
              {trust.map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <IconCheck size={18} className="text-res-teal shrink-0" aria-hidden="true" />
                  {t}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={`tel:${contact.phoneHref}`} className="inline-flex items-center gap-2 rounded-full border-2 border-white/40 px-5 py-2.5 font-semibold hover:border-res-teal">
                <IconPhone size={18} aria-hidden="true" /> Call
              </a>
              <a href={`sms:${contact.phoneHref}`} className="inline-flex items-center gap-2 rounded-full border-2 border-white/40 px-5 py-2.5 font-semibold hover:border-res-teal">
                <IconMessage size={18} aria-hidden="true" /> Text
              </a>
            </div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className={`scroll-mt-20 ${section}`}>
        <div className="max-w-6xl mx-auto px-4">
          <h2 className={heading}>How it works</h2>
          <ol className="relative mt-6 md:mt-12 grid md:grid-cols-3 gap-6 md:gap-8">
            {/* Line joining the numbers: across on desktop, down on phones. */}
            <div className="hidden md:block absolute top-6 left-[16.67%] right-[16.67%] h-0.5 bg-res-teal/30" aria-hidden="true" />
            {steps.map((s, i) => (
              <li key={s.title} className="relative flex gap-4 md:flex-col md:items-center md:text-center">
                {i < steps.length - 1 && (
                  <div className="md:hidden absolute left-5 top-10 -bottom-6 w-0.5 bg-res-teal/30" aria-hidden="true" />
                )}
                <span
                  className="relative grid place-items-center h-10 w-10 md:h-12 md:w-12 shrink-0 rounded-full text-white font-bold shadow-md ring-4 ring-white"
                  style={{ backgroundColor: s.color }}
                >
                  {i + 1}
                </span>
                <div className="pt-0.5 md:pt-0">
                  <p className="md:mt-4 text-xs font-medium uppercase tracking-wider text-slate-500">{s.when}</p>
                  <p className="mt-0.5 md:mt-1 text-lg font-bold text-res-navy leading-snug">{s.title}</p>
                  <p className="mt-1 text-sm md:text-base text-slate-600 md:max-w-xs">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-8 md:mt-12 mx-auto w-fit flex items-center gap-3 rounded-2xl md:rounded-full bg-[#A7E1E8] px-5 md:px-6 py-3 text-[16.8px] md:text-[19.2px] text-res-navy shadow-sm">
            <IconCamera size={24} className="shrink-0 text-res-teal-dark" aria-hidden="true" />
            <span><span className="font-semibold">Photo proof on every visit.</span> We snap a photo when your trash cans go out and when they&apos;re back.</span>
          </p>
        </div>
      </section>

      <section className={`${section} bg-slate-50`}>
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-2xl md:text-[2.4rem] font-bold text-center">Who is it for?</h2>
          <div className="mt-6 md:mt-12 grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
            {/* Wide lead tile: the reason the business exists. */}
            <div className="col-span-2 lg:col-span-4 flex items-start gap-3 md:gap-5 rounded-2xl md:rounded-3xl bg-white border border-slate-200 p-5 md:p-8">
              <IconUser className="size-[30px] md:size-[40px] text-res-teal-dark shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold text-lg md:text-[1.5rem] leading-snug">You</p>
                <p className="mt-1 md:mt-1.5 md:text-lg text-slate-600 leading-snug">
                  Everyday people, like you, who hate taking out the trash as much as we used to. That&apos;s why we built this business.
                </p>
              </div>
            </div>
            {audiences.map((a) => {
              const body = (
                <>
                  <a.icon className="size-[26px] md:size-[34px] text-res-teal-dark" aria-hidden="true" />
                  <p className="mt-2 md:mt-3 font-semibold md:text-[1.3rem] leading-snug">{a.title}</p>
                  <p className="mt-1 md:mt-1.5 text-sm md:text-lg text-slate-600 leading-snug">{a.text}</p>
                  {a.href && <p className="mt-2 md:mt-3 text-sm md:text-lg font-semibold text-res-teal-dark">Learn more →</p>}
                </>
              );
              const box = "rounded-2xl md:rounded-3xl bg-white border border-slate-200 p-4 md:p-8";
              return a.href ? (
                <Link key={a.title} href={a.href} className={`${box} hover:border-res-teal`}>{body}</Link>
              ) : (
                <div key={a.title} className={box}>{body}</div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="plans" className={section}>
        <div className="max-w-6xl mx-auto px-4">
          <h2 className={heading}>Plans</h2>
          <div className="mt-6 md:mt-10">
            <PlanCards />
          </div>
          <p className="mt-5 text-center text-sm text-slate-600 max-w-md mx-auto">
            Steep driveway, stairs, or a long walk to the curb? We&apos;ll text you a custom price.{" "}
            <Link href="/residential/pricing" className="font-semibold text-res-teal-dark underline underline-offset-4 whitespace-nowrap">Full pricing</Link>
          </p>
        </div>
      </section>

      <Reviews className="pb-10 md:pb-16" />
      <OurWork />

      <section className={`${section} bg-slate-50`}>
        <div className="max-w-3xl mx-auto px-4">
          <h2 className={heading}>Curbside trash can service in San Diego and North County</h2>
          <p className="mt-4 text-slate-700 leading-relaxed">
            Doorstep Disposal is a trash valet service for homes. The evening before your trash day, we take your trash,
            recycling and green waste cans curbside. After the truck comes, we bring them back to your side yard or garage.
            No more hauling heavy trash cans down the driveway or leaving them at the street all day.
          </p>
          <p className="mt-4 text-slate-700 leading-relaxed">
            You may have heard it called bin valet, trash valet, trash can valet or trash can to curb service. It&apos;s all
            the same thing: your cans to the curb and back, every week.
          </p>
          <p className="mt-4 text-sm text-slate-600 leading-relaxed">
            <span className="font-semibold text-res-navy">Where we work:</span> {residential.serviceCities.join(", ")}.{" "}
            <Link href="/residential/service-area" className="font-semibold text-res-teal-dark underline underline-offset-4 whitespace-nowrap">Check your ZIP</Link>
          </p>
          <ul className="mt-4 flex flex-wrap gap-2">
            <li>
              <Link href="/residential/north-county" className="inline-block rounded-full bg-white border border-slate-200 px-3 py-1.5 text-sm font-medium hover:border-res-teal">
                Trash can valet in North County
              </Link>
            </li>
            {cityPages.map((c) => (
              <li key={c.slug}>
                <Link href={`/residential/${c.slug}`} className="inline-block rounded-full bg-white border border-slate-200 px-3 py-1.5 text-sm font-medium hover:border-res-teal">
                  Trash can valet in {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={`${section} bg-res-mist`}>
        <div className="max-w-3xl mx-auto px-4">
          <h2 className={heading}>Questions</h2>
          <div className="mt-4 md:mt-8 divide-y divide-slate-300/60">
            {faqs.slice(0, 4).map((f) => (
              <details key={f.q} className="py-3.5 md:py-4 group">
                <summary className="cursor-pointer font-semibold list-none flex justify-between gap-4">
                  {f.q}
                  <span className="text-res-teal-dark text-xl leading-none group-open:rotate-45 transition-transform" aria-hidden="true">+</span>
                </summary>
                <p className="mt-2 text-slate-700">{f.a}</p>
              </details>
            ))}
          </div>
          <p className="mt-5 text-center">
            <Link href="/residential/faq" className="font-semibold text-res-teal-dark underline underline-offset-4">All questions</Link>
          </p>
        </div>
      </section>

      <section className={section}>
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h2 className={heading}>Rather talk to a person?</h2>
          <p className="mt-3 md:text-lg text-slate-700">
            Call or text us at{" "}
            <a href={`tel:${contact.phoneHref}`} className="font-semibold text-res-teal-dark whitespace-nowrap">{contact.phone}</a>.
          </p>
        </div>
      </section>

      <StickyCta />
    </>
  );
}
