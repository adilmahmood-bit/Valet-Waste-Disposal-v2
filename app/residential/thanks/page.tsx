import type { Metadata } from "next";
import Link from "next/link";
import { residential } from "@/config/residential";
import { addDays, formatLong } from "@/lib/residential/schedule";
import { GOOGLE_REVIEW } from "@/components/residential/schema";
import TrackEvent from "@/components/TrackEvent";
import ClearCart from "@/components/residential/ClearCart";

export const metadata: Metadata = { title: "Thank you", robots: { index: false } };

export default async function ThanksPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { status, start, name, saved, n, quotes, new: isNew } = await searchParams;
  const { contact, payments } = residential;
  const quote = status === "quote_needed";
  const unpaid = status === "unpaid";
  const count = Number(n) > 1 ? Math.min(Number(n), 20) : 1;
  const quoteCount = Number(quotes) > 0 ? Math.min(Number(quotes), 20) : 0;
  const validStart = start && /^\d{4}-\d{2}-\d{2}$/.test(start) ? start : null;

  return (
    <div className="max-w-xl mx-auto px-4 py-12 md:py-16">
      {/* Counts a finished sign-up (not the unpaid case, where the person still has to pay). */}
      {!unpaid && <TrackEvent name={quote ? "quote_request" : "sign_up"} />}
      {/* Someone who backed out of the card page keeps their cart. */}
      {!unpaid && <ClearCart />}
      <h1 className="text-3xl md:text-4xl font-bold">{name ? `Thank you, ${name}!` : "Thank you!"}</h1>

      {unpaid ? (
        <div className="mt-6 space-y-4 text-lg text-slate-700">
          <p>We saved your sign-up, but your card wasn&apos;t saved.</p>
          <p>No charge was made. We&apos;ll text you to finish setting up billing, or you can call or text us anytime.</p>
          <p><Link href="/residential/cart" className="font-semibold text-res-teal-dark underline">Go back to your cart</Link></p>
        </div>
      ) : quote ? (
        <div className="mt-6 space-y-4 text-lg text-slate-700">
          <p>We got your request.</p>
          <p>
            We&apos;ll look at your access notes and text you a custom price. Your service starts once you approve it.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          <p className="text-lg text-slate-700">{count > 1 ? `We got your sign-up for ${count} properties.` : "We got your sign-up."}</p>
          {validStart && (
            <div className="rounded-2xl bg-res-mist p-5">
              <p className="text-sm font-semibold uppercase tracking-wide text-res-teal-dark">{payments.enabled ? "Earliest first service, once approved" : count > 1 ? "Your earliest first service" : "Your first service"}</p>
              <p className="mt-2 text-lg">
                Cans out: <strong>evening of {formatLong(addDays(validStart, -1))}</strong>
              </p>
              <p className="text-lg">
                Pickup and cans back: <strong>{formatLong(validStart)}</strong>
              </p>
            </div>
          )}
          {quoteCount > 0 && (
            <p className="text-slate-700">
              {quoteCount === 1 ? "One property needs" : `${quoteCount} properties need`} a custom price because of access. We&apos;ll text you a price, and service there starts once you approve it.
            </p>
          )}
          {!payments.enabled && (
            <p className="text-slate-700">We&apos;ll text you to set up billing before your first visit.</p>
          )}
          {payments.enabled && saved && (
            <p className="text-slate-700">
              Your card is saved and hasn&apos;t been charged. We review every property first. Once we approve {count > 1 ? "yours" : "it"}, we&apos;ll charge your card and email you your first service date.
            </p>
          )}
          <p className="text-slate-700">A confirmation email is on its way.</p>
          {!isNew && (
            <p className="text-slate-700">
              You already had an account with this email, so your password didn&apos;t change. Check your schedule and visit photos anytime in{" "}
              <Link href="/account" className="font-semibold text-res-teal-dark underline">your account</Link>.
            </p>
          )}
        </div>
      )}

      {isNew && (
        <div className="mt-8 rounded-2xl bg-res-mist p-5">
          <p className="font-semibold">Open your account</p>
          <p className="mt-1 text-slate-700">We emailed you a link to confirm your email. Open it to see your schedule and visit photos. After that, you can sign in with your password.</p>
        </div>
      )}

      <div className="mt-8 rounded-2xl border border-slate-200 p-5">
        <p className="font-semibold">Questions?</p>
        <p className="mt-1 text-slate-700">
          Call or text us at{" "}
          <a href={`tel:${contact.phoneHref}`} className="font-semibold text-res-teal-dark whitespace-nowrap">{contact.phone}</a>.
        </p>
      </div>

      {/* Shown on the happy path only; the review ask is for after the first service. */}
      {!unpaid && !quote && (
        <div className="mt-8 rounded-2xl bg-res-mist p-5">
          <p className="font-semibold">After your first service</p>
          <p className="mt-1 text-slate-700">If you like how it goes, a Google review helps your neighbors find us.</p>
          <a href={GOOGLE_REVIEW} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block rounded-full border-2 border-res-teal-dark bg-res-teal-dark px-5 py-2.5 text-sm font-semibold text-white hover:border-res-navy hover:bg-res-navy">
            Review us on Google
          </a>
        </div>
      )}

      <div className="mt-8 flex flex-col sm:flex-row gap-3">
        <Link href="/residential/signup/full?add=1" className="text-center rounded-full border-2 border-res-teal-dark bg-res-teal-dark px-6 py-3 font-semibold text-white hover:border-res-navy hover:bg-res-navy">
          Add another property
        </Link>
        <Link href="/" className="text-center rounded-full px-6 py-3 font-semibold text-res-teal-dark">
          Back to home
        </Link>
      </div>
    </div>
  );
}
