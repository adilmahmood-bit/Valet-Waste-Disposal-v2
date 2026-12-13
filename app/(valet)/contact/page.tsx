import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import { DOORSTEP } from "@/lib/sites";

const PHONE = "619-324-8875";
const EMAIL = "contact@valetwastedisposal.com";

// valetwastedisposal.com/contact. The quote form itself stays on the homepage (/#contact).
export const metadata: Metadata = {
  title: { absolute: "Contact Us | Valet Waste Disposal" },
  description: `Call or text Valet Waste Disposal at ${PHONE}, email us, or book a free pad walk at your San Diego County apartment community.`,
  alternates: { canonical: "/contact" },
};

const a = "font-semibold text-[#1B4F72] underline underline-offset-2";

export default function ContactPage() {
  return (
    <>
      <div className="bg-white">
        <article className="max-w-3xl mx-auto px-4 py-12 md:py-16">
          <h1 className="text-3xl md:text-4xl font-bold text-[#1B4F72]">Contact us</h1>
          <p className="mt-3 leading-relaxed text-slate-700">For apartment owners, property managers and residents of the communities we serve.</p>
          <dl className="mt-6 space-y-5 text-slate-700">
            <div>
              <dt className="font-semibold">Call or text</dt>
              <dd className="mt-1"><a href="tel:+16193248875" className={a}>{PHONE}</a></dd>
            </div>
            <div>
              <dt className="font-semibold">Email</dt>
              <dd className="mt-1"><a href={`mailto:${EMAIL}`} className={`${a} break-all`}>{EMAIL}</a></dd>
            </div>
            <div>
              <dt className="font-semibold">Get a quote</dt>
              <dd className="mt-1"><Link href="/#contact" className={a}>Book a free 15-minute pad walk</Link></dd>
            </div>
            <div>
              <dt className="font-semibold">Live in a house or host a rental?</dt>
              <dd className="mt-1"><a href={`${DOORSTEP}/contact`} className={a}>Contact Doorstep Disposal</a></dd>
            </div>
          </dl>
        </article>
      </div>
      <Footer />
    </>
  );
}
