import type { Metadata } from "next";
import { residential } from "@/config/residential";

// The "license" and "acquireLicensePage" that our photos' structured data points to (OurWork.tsx), which
// Google Search Console asks for. Kept out of search results, the sitemap and llms.txt on purpose.
// Don't block it in robots.txt: Google needs to be able to open it.
export const metadata: Metadata = {
  title: "Photo Use",
  description: "Who owns the photos on this site and how to ask to use one.",
  alternates: { canonical: "/residential/photo-use" },
  robots: { index: false },
};

const link = "font-semibold text-res-teal-dark underline underline-offset-4";

export default function PhotoUsePage() {
  const { contact } = residential;
  return (
    <article className="max-w-3xl mx-auto px-4 py-12 md:py-16">
      <h1 className="text-3xl md:text-4xl font-bold">Photo use</h1>
      <p className="mt-4 leading-relaxed text-slate-700">
        The service photos in &quot;Our work around San Diego&quot; belong to Doorstep Disposal. Please don&apos;t copy, edit or
        publish them without our written permission.
      </p>
      <h2 className="mt-10 text-xl md:text-2xl font-bold">Want to use one?</h2>
      <p className="mt-3 leading-relaxed text-slate-700">
        Email <a href={`mailto:${contact.email}`} className={`${link} break-all`}>{contact.email}</a> and tell us which photo
        you&apos;d like and where it will appear.
      </p>
    </article>
  );
}
