import type { Metadata } from "next";
import FreeTrialForm from "@/components/residential/FreeTrialForm";
import { residential } from "@/config/residential";

// The "Free trial" button in the header leads here (Adnan, 2026-12-24). We call to set the trial up.
// Kept out of search until the trial terms are final.
export const metadata: Metadata = { title: "Free Trial", robots: { index: false } };

export default function FreeTrialPage() {
  const { contact } = residential;
  return (
    <div className="max-w-xl mx-auto px-4 py-10 md:py-14">
      <h1 className="text-3xl md:text-4xl font-bold">Try us free</h1>
      <p className="mt-2 text-slate-700">
        We&apos;ll take your cans to the curb and back, free. Tell us where they are and we&apos;ll call you to set it up. Or call or text{" "}
        <a href={`tel:${contact.phoneHref}`} className="font-semibold text-res-teal-dark underline underline-offset-4 whitespace-nowrap">{contact.phone}</a>.
      </p>
      <div className="mt-8"><FreeTrialForm /></div>
    </div>
  );
}
