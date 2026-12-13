import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import { DOORSTEP } from "@/lib/sites";

// valetwastedisposal.com/about. Only facts already stated elsewhere on the site.
export const metadata: Metadata = {
  title: { absolute: "About Us | Valet Waste Disposal" },
  description: "Valet Waste Disposal is a locally owned, owner-operated valet trash company for apartment communities in San Diego County.",
  alternates: { canonical: "/about" },
};

const h2 = "mt-10 text-xl md:text-2xl font-bold text-[#1B4F72]";
const p = "mt-3 leading-relaxed text-slate-700";
const a = "font-semibold text-[#1B4F72] underline underline-offset-2";

export default function AboutPage() {
  return (
    <>
      <div className="bg-white">
        <article className="max-w-3xl mx-auto px-4 py-12 md:py-16">
          <h1 className="text-3xl md:text-4xl font-bold text-[#1B4F72]">About Valet Waste Disposal</h1>
          <p className={p}>
            We provide nightly doorstep valet trash for apartment communities across San Diego County. We&apos;re locally owned and
            owner-operated: the owner walks your property and answers your calls, and that doesn&apos;t change after you sign.
          </p>

          <h2 className={h2}>How we work</h2>
          <ul className="mt-3 list-disc pl-6 space-y-1.5 text-slate-700 leading-relaxed">
            <li>Every attendant is a W-2 employee, background-checked and uniformed.</li>
            <li>Every bag goes into the dumpster or compactor. Dumpsters are leveled and the pad is swept each service night.</li>
            <li>You get a photo-verified report every service night.</li>
            <li>We&apos;re Greystar NetVendor compliant and carry auto and commercial liability insurance.</li>
            <li>We&apos;re a 2026 member of the Southern California Rental Housing Association.</li>
          </ul>

          <h2 className={h2}>Homes and short-term rentals</h2>
          <p className={p}>
            We also run <a href={DOORSTEP} className={a}>Doorstep Disposal</a>, which takes trash cans to the curb and back for
            San Diego and North County homes and rentals.
          </p>

          <h2 className={h2}>Talk to us</h2>
          <p className={p}>
            <Link href="/contact" className={a}>Contact us</Link> or <Link href="/#contact" className={a}>book a free 15-minute pad walk</Link>.
          </p>
        </article>
      </div>
      <Footer />
    </>
  );
}
