import type { Metadata } from "next";
import Link from "next/link";
import { residential } from "@/config/residential";
import { VALET } from "@/lib/sites";

// Shown at yourdoorstepdisposal.com/contact (proxy.ts).
export const metadata: Metadata = {
  title: { absolute: "Contact Us | Doorstep Disposal" },
  description: `Call or text Doorstep Disposal at ${residential.contact.phone}, or email us, about trash can valet service in San Diego and North County.`,
  alternates: { canonical: "/contact" },
};

const a = "font-semibold text-res-teal-dark underline underline-offset-4";

export default function ContactPage() {
  const { contact } = residential;
  return (
    <article className="max-w-3xl mx-auto px-4 py-12 md:py-16">
      <h1 className="text-3xl md:text-4xl font-bold">Contact us</h1>
      <p className="mt-3 leading-relaxed text-slate-700">Questions about service, your account or your trash day? Call, text or email.</p>
      <dl className="mt-6 space-y-5">
        <div>
          <dt className="font-semibold">Call or text</dt>
          <dd className="mt-1">
            <a href={`tel:${contact.phoneHref}`} className={a}>{contact.phone}</a> or{" "}
            <a href={`sms:${contact.phoneHref}`} className={a}>send a text</a>
          </dd>
        </div>
        <div>
          <dt className="font-semibold">Email</dt>
          <dd className="mt-1"><a href={`mailto:${contact.email}`} className={`${a} break-all`}>{contact.email}</a></dd>
        </div>
      </dl>
      <h2 className="mt-10 text-xl md:text-2xl font-bold">Quick links</h2>
      <ul className="mt-3 space-y-2">
        <li><Link href="/residential/signup" className={a}>Start service</Link></li>
        <li><Link href="/residential/service-area" className={a}>Check if we serve your street</Link></li>
        <li><Link href="/residential/faq" className={a}>Common questions</Link></li>
        <li><Link href="/account" className={a}>Customer sign-in</Link></li>
        <li><a href={VALET} className={a}>Valet trash for apartment communities</a></li>
      </ul>
    </article>
  );
}
