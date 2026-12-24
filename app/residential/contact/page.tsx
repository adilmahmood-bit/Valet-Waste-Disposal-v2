import type { Metadata } from "next";
import Link from "next/link";
import { residential } from "@/config/residential";
import ContactForm from "@/components/residential/ContactForm";
import { topicMessage } from "@/components/residential/contactTopics";

// Shown at yourdoorstepdisposal.com/contact (proxy.ts).
export const metadata: Metadata = {
  title: { absolute: "Contact Us | Doorstep Disposal" },
  description: `Send Doorstep Disposal a message, or call or text ${residential.contact.phone}, about trash can valet service in San Diego and North County.`,
  alternates: { canonical: "/contact" },
};

const a = "font-semibold text-res-teal-dark underline underline-offset-4";

export default async function ContactPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // The ZIP or city from the ZIP check, when they came from there.
  const { place, about } = await searchParams;
  const { contact } = residential;
  return (
    <div className="max-w-xl mx-auto px-4 py-10 md:py-14">
      <h1 className="text-3xl md:text-4xl font-bold">Contact us</h1>
      <p className="mt-2 text-slate-700">
        Send us a message, or call or text{" "}
        <a href={`tel:${contact.phoneHref}`} className={`${a} whitespace-nowrap`}>{contact.phone}</a>.
      </p>
      <div className="mt-8">
        <ContactForm place={typeof place === "string" ? place.slice(0, 80) : undefined} message={topicMessage(about)} />
      </div>
      <p className="mt-8 text-slate-700">
        Ready to start? <Link href="/residential/signup/full" className={a}>Sign up online</Link>. Already a customer?{" "}
        <Link href="/account" className={a}>Sign in</Link>.
      </p>
    </div>
  );
}
