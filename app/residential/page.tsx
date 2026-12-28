import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { IconHome, IconPlaneDeparture, IconHeartHandshake, IconBuildingCottage, IconPhone, IconMessage, IconCheck, IconUser } from "@tabler/icons-react";
import { residential, planById, money } from "@/config/residential";
import { SITE, residentialBusiness, businessRef, areaServed, offers } from "@/components/residential/schema";
import JsonLd from "@/components/JsonLd";
import AddToCart from "@/components/residential/AddToCart";
import StickyCta from "@/components/residential/StickyCta";
import { cityPages } from "@/components/residential/cities";
import ZipCheck from "@/components/residential/ZipCheck";
import Reviews from "@/components/residential/Reviews";
import OurWork from "@/components/residential/OurWork";
import PhotoProof from "@/components/residential/PhotoProof";

// Step colors match the "Nightly Routine" steps on the multifamily home page.
const steps = [
  { color: "#1B4F72", when: "Once", title: "Sign up", text: "Pick your plan and tell us your trash day and where your trash cans live." },
  { color: "#2C7FB8", when: "Evening before pickup", title: "Cans out", text: "We roll your cans to the curb." },
  { color: "#C9622B", when: "After pickup", title: "Cans back", text: "We bring them back to their spot. Your curb stays clear." },
];

const audiences = [
  { icon: IconBuildingCottage, title: "Short-term rentals", text: "Airbnb and Vrbo guests don't need to know your trash day.", href: "/hosts" },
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
// "Bin-to-curb" and "bin pulling" are in How it works and Where we work (added 2026-12-25).
// The price in the description comes from config, so it changes when the plans do.
const weeklyPlan = planById("weekly")!;
export const metadata: Metadata = {
  title: { absolute: "Trash Valet San Diego: Trash Can & Bin Valet | Doorstep Disposal" },
  description:
    "Weekly trash valet in San Diego and North County. We roll your cans to the curb and back. " +
    `From ${money(weeklyPlan.basePrice)}/month.`,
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
        alternateName: ["Bin-to-curb service", "Bin pulling service"],
        serviceType: "Curbside trash can service",
        url: SITE,
        description: "We take trash cans to the curb the evening before pickup and bring them back after.",
        provider: businessRef(),
        areaServed: areaServed(),
        offers: offers(),
      },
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
              <span className="block mt-2 md:mt-3 text-[2rem] md:text-5xl font-bold leading-[1.15]">Your trash bins to the curb and back, every week.</span>
            </h1>
            <p className="mt-3 md:mt-4 md:text-lg text-white/85">
              Out the evening before pickup, back after the truck comes, with a photo each time.
            </p>
            <div className="mt-6 max-w-md">
              <p className="font-semibold text-sm md:text-base mb-2">Check if we serve your street</p>
              <div className="text-shadow-none">
                <ZipCheck dark />
              </div>
              <p className="mt-3 text-sm text-white/75">
                From <span className="font-semibold text-white">{money(weekly.basePrice)}/month</span> for up to {weekly.includedBins} cans. Extra cans {money(weekly.extraBinPrice)} each per month.
              </p>
              <AddToCart plan={weekly.id} className="md:hidden text-shadow-none mt-4 block w-full rounded-full bg-res-teal-dark px-6 py-3.5 font-semibold text-white" />
              <Link
                href="/residential/pricing"
                className="text-shadow-none mt-3 md:mt-4 block w-full sm:inline-block sm:w-auto rounded-full border-2 border-res-teal-dark bg-res-teal-dark px-6 py-3 text-center font-semibold text-white hover:border-res-teal hover:bg-res-teal"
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
          <div className="lift hidden md:block rounded-3xl bg-res-navy/80 border border-white/10 p-8">
            <p className="text-sm text-white/70">{weekly.name}</p>
            <p className="mt-1 flex items-baseline gap-2">
              <span className="text-5xl font-bold">{money(weekly.basePrice)}</span>
              <span className="text-xl font-medium text-white/70">/ month</span>
            </p>
            <p className="mt-2 text-white/80">Up to {weekly.includedBins} cans. Month-to-month.</p>
            <p className="text-white/80">Extra cans {money(weekly.extraBinPrice)} each per month.</p>
            <ul className="mt-6 space-y-3 text-white/90">
              {trust.map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <IconCheck size={18} className="text-res-teal shrink-0" aria-hidden="true" />
                  {t}
                </li>
              ))}
            </ul>
            <AddToCart plan={weekly.id} className="mt-6 block w-full rounded-full bg-res-teal-dark px-6 py-3 font-semibold text-white hover:bg-res-teal" />
            <div className="mt-3 flex flex-wrap justify-center gap-3">
              <a href={`tel:${contact.phoneHref}`} className="inline-flex items-center gap-2 rounded-full border-2 border-res-teal-dark bg-res-teal-dark px-5 py-2.5 font-semibold text-white hover:border-res-teal hover:bg-res-teal">
                <IconPhone size={18} aria-hidden="true" /> Call
              </a>
              <a href={`sms:${contact.phoneHref}`} className="inline-flex items-center gap-2 rounded-full border-2 border-res-teal-dark bg-res-teal-dark px-5 py-2.5 font-semibold text-white hover:border-res-teal hover:bg-res-teal">
                <IconMessage size={18} aria-hidden="true" /> Text
              </a>
            </div>
          </div>
        </div>
      </section>

      <Reviews />

      <section id="how-it-works" className={`scroll-mt-20 bg-slate-50 ${section}`}>
        <div className="max-w-6xl mx-auto px-4">
          <h2 className={heading}>How our bin-to-curb service works</h2>
          <p className="mt-2 md:mt-3 text-center text-slate-600">We do the bin pulling every week: out to the curb, then back to their spot.</p>
          <ol className="relative mt-6 md:mt-12 grid md:grid-cols-3 gap-6 md:gap-8">
            {/* Line joining the numbers: across on desktop, down on phones. */}
            <div className="hidden md:block absolute top-6 left-[16.67%] right-[16.67%] h-0.5 bg-res-teal/30" aria-hidden="true" />
            {steps.map((s, i) => (
              <li key={s.title} className="relative flex gap-4 md:flex-col md:items-center md:text-center">
                {i < steps.length - 1 && (
                  <div className="md:hidden absolute left-5 top-10 -bottom-6 w-0.5 bg-res-teal/30" aria-hidden="true" />
                )}
                <span
                  className="relative grid place-items-center h-10 w-10 md:h-12 md:w-12 shrink-0 rounded-full text-white font-bold shadow-md ring-4 ring-slate-50"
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
        </div>
      </section>

      <PhotoProof />

      <section className={section}>
        <div className="max-w-6xl mx-auto px-4">
          <h2 className={heading}>Who we serve</h2>
          <div className="mt-6 md:mt-12 grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
            {/* Wide lead tile: the reason the business exists. Keep it (Adil, 2026-12-24). */}
            <div className="lift col-span-2 lg:col-span-4 flex items-start md:items-center gap-4 md:gap-6 rounded-2xl md:rounded-3xl bg-white border border-slate-200 p-4 md:p-6">
              <IconUser className="size-[30px] md:size-[40px] text-res-teal-dark shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold text-lg md:text-xl leading-snug">You</p>
                <p className="mt-1 text-sm md:text-base text-slate-600 leading-snug">
                  Everyday people, like you, who hate taking out the trash as much as we used to. That&apos;s why we built this business.
                </p>
              </div>
            </div>
            {audiences.map((a) => {
              const body = (
                <>
                  <a.icon className="size-[26px] md:size-[34px] text-res-teal-dark" aria-hidden="true" />
                  <p className="mt-2 md:mt-3 font-semibold md:text-lg leading-snug">{a.title}</p>
                  <p className="mt-1 md:mt-1.5 text-sm md:text-base text-slate-600 leading-snug">{a.text}</p>
                  {a.href && <p className="mt-2 md:mt-3 text-sm md:text-base font-semibold text-res-teal-dark">Learn more →</p>}
                </>
              );
              const box = "lift rounded-2xl md:rounded-3xl bg-white border border-slate-200 p-4 md:p-6";
              return a.href ? (
                <Link key={a.title} href={a.href} className={`${box} hover:border-res-teal`}>{body}</Link>
              ) : (
                <div key={a.title} className={box}>{body}</div>
              );
            })}
          </div>
        </div>
      </section>

      <OurWork />

      <section className={`${section} bg-slate-50`}>
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className={heading}>Where we work</h2>
          <p className="mt-3 text-slate-700">Valet trash, bin-to-curb, can-to-curb and bin pulling service across San Diego and North County.</p>
          <ul className="mt-5 flex flex-wrap justify-center gap-2">
            {[{ slug: "north-county", name: "North County" }, ...cityPages].map((c) => (
              <li key={c.slug}>
                <Link href={`/residential/${c.slug}`} className="inline-block rounded-full bg-white border border-slate-200 px-3 py-1.5 text-sm font-medium hover:border-res-teal">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-slate-700">
            Not sure when your trash day is? See the{" "}
            <Link href="/residential/trash-day" className="font-semibold text-res-teal-dark underline underline-offset-4">San Diego trash pickup schedule</Link>.
          </p>
        </div>
      </section>

      <StickyCta />
    </>
  );
}
