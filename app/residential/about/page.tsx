import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { IconBrandLinkedin, IconCamera, IconMail, IconMapPin, IconPhone, IconQuoteFilled, IconShieldCheck, IconHomeHeart } from "@tabler/icons-react";
import { residential } from "@/config/residential";
import { VALET } from "@/lib/sites";
import Reviews from "@/components/residential/Reviews";

// Shown at yourdoorstepdisposal.com/about (proxy.ts). Only facts stated elsewhere on the site or given by Adil (2026-12-24).
// The order of the sections follows trashdaymadeeasy.com/about, at Adil's request; the words are our own.
export const metadata: Metadata = {
  title: { absolute: "About Us | Doorstep Disposal" },
  description: "Doorstep Disposal is a locally owned San Diego trash can valet service for homes and short-term rentals, started by Adil Mahmood in June 2026.",
  alternates: { canonical: "/about" },
};

const LINKEDIN = "https://www.linkedin.com/in/adil-mahmood-24270796/";
const eyebrow = "text-xs md:text-sm font-semibold uppercase tracking-[0.15em]";
const h2 = "mt-2 text-2xl md:text-4xl font-bold leading-tight";
const p = "mt-4 leading-relaxed text-slate-700 md:text-lg";
const a = "font-semibold text-res-teal-dark underline underline-offset-4";

const promises = [
  { icon: IconCamera, title: "Photo proof", text: "We take a photo when your cans go out and another when they're back. See them anytime in your online account." },
  { icon: IconShieldCheck, title: "People you can trust", text: "Our staff are background-checked and we carry general liability insurance. Gate codes are stored encrypted." },
  { icon: IconHomeHeart, title: "Local and accountable", text: "No gig workers managed from 3 states over. If anything goes wrong, the owner shows up the same day." },
];

export default function AboutPage() {
  const { contact } = residential;
  const row = "flex items-center gap-4";
  const tile = "grid size-11 shrink-0 place-items-center rounded-xl bg-res-teal-dark";
  const outline = "block rounded-full border-2 border-white/60 px-6 py-3.5 text-center font-semibold hover:border-res-teal hover:text-res-teal";
  return (
    <>
      <section className="relative overflow-hidden bg-res-navy text-white">
        <Image src="/our-work/trash-can-valet-solana-beach.jpg" alt="" fill loading="eager" fetchPriority="high" quality={50} sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-res-navy/75" aria-hidden="true" />
        <div className="relative mx-auto max-w-3xl px-4 py-14 md:py-24 text-center text-shadow-md text-shadow-black/60">
          <p className={`${eyebrow} text-[#7FDDE6]`}>Our story</p>
          <h1 className="mt-3 text-[2rem] md:text-5xl font-bold leading-[1.15]">About Doorstep Disposal</h1>
          <p className="mx-auto mt-4 max-w-xl text-white/90 md:text-lg">Locally owned in San Diego, and here so you never have to think about trash day.</p>
        </div>
      </section>

      <section className="py-12 md:py-20">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 md:grid-cols-2 md:items-center md:gap-14">
          <div>
            <p className={`${eyebrow} text-res-teal-dark`}>How it started</p>
            <h2 className={h2}>It started with <span className="text-res-teal-dark">my neighbor.</span></h2>
            <p className={p}>
              I had an elderly neighbor whose children had moved away, and she needed help with the trash. If I wasn&apos;t there, she might
              not have had anyone reliable to do it. That&apos;s when I realized people all across San Diego need a trash service they can
              rely on. She was my first customer, and she doesn&apos;t pay a thing.
            </p>
            <p className={p}>
              I know the other side of it too. One Fourth of July, trash day was delayed and I forgot. I had piles of trash sitting for an
              extra week, and I wished somebody else was keeping track.
            </p>
            <p className={p}>
              Now we do that for others. We roll your cans to the curb the evening before pickup and bring them back after, every week.
            </p>
          </div>
          <figure className="lift rounded-3xl bg-res-navy p-7 md:p-10 text-white">
            <IconQuoteFilled size={36} className="text-res-teal" aria-hidden="true" />
            <blockquote className="mt-3 text-lg md:text-2xl font-medium leading-relaxed">
              I never want my customers to think about trash day again.
            </blockquote>
            <figcaption className="mt-5 font-semibold text-[#7FDDE6]">Adil Mahmood, Founder</figcaption>
          </figure>
        </div>
      </section>

      <section className="bg-res-mist py-12 md:py-20">
        <div className="mx-auto max-w-5xl px-4 md:flex md:items-center md:gap-14">
          <a
            href={LINKEDIN}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Adil Mahmood on LinkedIn (opens in a new tab)"
            className="relative mx-auto block size-48 shrink-0 md:mx-0 md:size-64"
          >
            <Image src="/about/adil-mahmood-founder.jpg" alt="Adil Mahmood, founder of Doorstep Disposal" width={800} height={800} sizes="(min-width: 768px) 256px, 192px" className="lift size-full rounded-full border-4 border-res-teal object-cover" />
            <span className="absolute bottom-2 right-2 grid size-10 md:bottom-4 md:right-4 place-items-center rounded-lg bg-[#0A66C2] text-white shadow-md">
              <IconBrandLinkedin size={26} aria-hidden="true" />
            </span>
          </a>
          <div className="mt-7 md:mt-0">
            <p className={`${eyebrow} text-res-teal-dark`}>Meet the founder</p>
            <h2 className={h2}>Adil Mahmood</h2>
            <p className="mt-1 font-semibold text-res-teal-dark">Started Doorstep Disposal in June of 2026</p>
            <p className={p}>
              I moved to San Diego from Orange County in 2021. I lived downtown first, and now I&apos;m in Solana Beach. I love the sunny
              days, the laid-back attitude, the food and the ocean sunsets.
            </p>
            <p className={p}>
              I&apos;ve been in sales since before I graduated from college. Building relationships and adding value has always been a passion
              of mine, and now I get to help people with it too.
            </p>
            <p className={p}>
              We&apos;ve all been burned by somebody who promised one thing and then didn&apos;t deliver. I&apos;d never want that for our
              customers. That&apos;s why local ownership and accountability are key to how we work.
            </p>
            <p className={p}>
              Built for property managers, seniors and everyday people, like you, who hate or simply can&apos;t take out the trash. That&apos;s why we built this business.
            </p>
            <p className={p}>
              Doorstep Disposal is run by Valet Waste Disposal, which also provides <a href={VALET} className={a}>nightly valet trash for apartment communities</a>.
            </p>
            <p className="mt-5"><a href={LINKEDIN} target="_blank" rel="noopener noreferrer" className={a}>Connect with Adil on LinkedIn</a></p>
          </div>
        </div>
      </section>

      {/* Told by Adil (2026-12-24); the quote is from Dana's Google review, word for word. */}
      <section className="pt-12 md:pt-20">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 md:grid-cols-2 md:items-center md:gap-14">
          <div>
            <p className={`${eyebrow} text-res-teal-dark`}>Who we do it for</p>
            <h2 className={h2}>Dana&apos;s story</h2>
            <p className={p}>
              Dana&apos;s son moved out of state, and a few steps to the street made the trash cans awkward to manage. Dana called to see
              if we could help, and I called right back.
            </p>
            <p className={p}>Now we take the cans out and bring them back every week. Dana is exactly who we do this for.</p>
          </div>
          <figure className="lift rounded-3xl bg-[#A7E1E8] p-7 md:p-10">
            <IconQuoteFilled size={36} className="text-res-teal-dark" aria-hidden="true" />
            <blockquote className="mt-3 text-lg md:text-2xl font-medium leading-relaxed">
              Adil called me right back with costs and services. Very helpful. No more worries. Thank you.
            </blockquote>
            <figcaption className="mt-5 font-semibold">Dana, residential customer</figcaption>
          </figure>
        </div>
      </section>

      <section className="py-12 md:py-20">
        <div className="mx-auto max-w-6xl px-4 text-center">
          <p className={`${eyebrow} text-res-teal-dark`}>How we work</p>
          <h2 className={h2}>What you can count on</h2>
          <ul className="mt-8 grid gap-4 md:mt-12 md:grid-cols-3 md:gap-6">
            {promises.map((x) => (
              <li key={x.title} className="lift rounded-2xl border border-t-4 border-slate-200 border-t-res-teal bg-white p-6 md:p-8">
                <x.icon size={38} className="mx-auto text-res-teal-dark" aria-hidden="true" />
                <h3 className="mt-3 text-lg md:text-xl font-bold">{x.title}</h3>
                <p className="mt-2 leading-relaxed text-slate-700">{x.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Dana is above, so this uses the set without Dana. */}
      <Reviews page="str" />

      <section className="bg-res-navy py-12 md:py-20 text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 md:grid-cols-2 md:items-center md:gap-14">
          <div>
            <p className={`${eyebrow} text-[#7FDDE6]`}>Get in touch</p>
            <h2 className={h2}>Let us handle trash day</h2>
            <ul className="mt-7 space-y-5">
              <li className={row}>
                <span className={tile}><IconPhone size={22} aria-hidden="true" /></span>
                <span><span className="block font-semibold">Call or text</span><a href={`tel:${contact.phoneHref}`} className="text-white/85 hover:text-res-teal">{contact.phone}</a></span>
              </li>
              <li className={row}>
                <span className={tile}><IconMail size={22} aria-hidden="true" /></span>
                <span className="min-w-0"><span className="block font-semibold">Email</span><a href={`mailto:${contact.email}`} className="break-all text-white/85 hover:text-res-teal">{contact.email}</a></span>
              </li>
              <li className={row}>
                <span className={tile}><IconMapPin size={22} aria-hidden="true" /></span>
                <span><span className="block font-semibold">Where we work</span><Link href="/residential/service-area" className="text-white/85 hover:text-res-teal">San Diego and North County</Link></span>
              </li>
            </ul>
          </div>
          <div className="grid gap-3">
            <Link href="/residential/pricing" className="block rounded-full border-2 border-res-teal-dark bg-res-teal-dark px-6 py-3.5 text-center font-semibold hover:border-res-teal hover:bg-res-teal">See plans and pricing</Link>
            <Link href="/residential/service-area" className={outline}>Check if we serve your street</Link>
            <Link href="/contact" className={outline}>Contact us</Link>
          </div>
        </div>
      </section>
    </>
  );
}
