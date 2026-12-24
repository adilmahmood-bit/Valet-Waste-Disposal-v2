import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { IconBrandLinkedin } from "@tabler/icons-react";
import { residential } from "@/config/residential";
import { VALET } from "@/lib/sites";

// Shown at yourdoorstepdisposal.com/about (proxy.ts). Only facts stated elsewhere on the site or given by Adil (2026-12-24).
export const metadata: Metadata = {
  title: { absolute: "About Us | Doorstep Disposal" },
  description: "Doorstep Disposal is a locally owned San Diego trash can valet service for homes and short-term rentals, started by Adil Mahmood in June 2026.",
  alternates: { canonical: "/about" },
};

const LINKEDIN = "https://www.linkedin.com/in/adil-mahmood-24270796/";
const h2 = "mt-10 text-xl md:text-2xl font-bold";
const p = "mt-3 leading-relaxed text-slate-700";
const a = "font-semibold text-res-teal-dark underline underline-offset-4";

export default function AboutPage() {
  const { contact } = residential;
  return (
    <article className="max-w-3xl mx-auto px-4 py-12 md:py-16">
      <h1 className="text-3xl md:text-4xl font-bold">About Doorstep Disposal</h1>
      <p className={p}>
        We roll your trash, recycling and green waste cans to the curb the evening before pickup and bring them back after.
        Every week, for homes and short-term rentals in San Diego and North County.
      </p>
      <p className={p}>
        We built this business for everyday people who hate taking out the trash as much as we used to.
      </p>

      <section className="mt-10 rounded-3xl bg-res-mist p-6 md:p-8 sm:flex sm:items-center sm:gap-8">
        <a
          href={LINKEDIN}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Adil Mahmood on LinkedIn (opens in a new tab)"
          className="lift relative mx-auto block size-44 shrink-0 overflow-hidden rounded-2xl sm:mx-0 sm:size-56"
        >
          <Image src="/about/adil-mahmood-founder.jpg" alt="Adil Mahmood, founder of Doorstep Disposal" width={800} height={800} sizes="(min-width: 640px) 224px, 176px" className="size-full object-cover" />
          <span className="absolute bottom-2 right-2 grid size-9 place-items-center rounded-lg bg-[#0A66C2] text-white shadow-md">
            <IconBrandLinkedin size={24} aria-hidden="true" />
          </span>
        </a>
        <div className="mt-5 sm:mt-0">
          <h2 className="text-lg font-bold text-balance text-res-teal-dark">Started by Adil Mahmood in June of 2026</h2>
          <p className="mt-3 leading-relaxed text-slate-700 md:text-lg">
            Built for property managers, seniors and everyday people, like you, who hate or simply can&apos;t take out the trash. That&apos;s why we built this business.
          </p>
        </div>
      </section>

      <h2 className={h2}>Who we are</h2>
      <p className={p}>
        Doorstep Disposal is locally owned in San Diego. It is run by Valet Waste Disposal, which also provides{" "}
        <a href={VALET} className={a}>nightly valet trash for apartment communities</a>.
      </p>

      <h2 className={h2}>How we work</h2>
      <ul className="mt-3 list-disc pl-6 space-y-1.5 text-slate-700 leading-relaxed">
        <li>Our staff are background-checked.</li>
        <li>We take a photo when your cans go out and when they&apos;re back.</li>
        <li>We follow your city&apos;s holiday schedule.</li>
        <li>You don&apos;t need to be home.</li>
      </ul>

      <h2 className={h2}>Talk to us</h2>
      <p className={p}>
        Call or text <a href={`tel:${contact.phoneHref}`} className={`${a} whitespace-nowrap`}>{contact.phone}</a>, or see{" "}
        <Link href="/contact" className={a}>all the ways to reach us</Link>. Ready to start?{" "}
        <Link href="/residential/service-area" className={a}>Check if we serve your street</Link>.
      </p>
    </article>
  );
}
