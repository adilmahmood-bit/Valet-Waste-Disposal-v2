import type { Metadata } from "next";
import Link from "next/link";
import { SAVE_UNSENT_FORMS } from "@/lib/client/form-draft";
import Footer from "@/components/Footer";

// Valet Waste Disposal's privacy notice (valetwastedisposal.com/privacy): apartment valet trash for
// property managers and the residents of communities we serve. Doorstep Disposal (homes and
// short-term rentals) has its own notice at app/residential/privacy/page.tsx, shown at
// yourdoorstepdisposal.com/privacy.
// DRAFT. Needs attorney review. Written to CalOPPA (Bus. & Prof. Code 22575) and in the style of the
// CCPA, which doesn't currently apply to us (see 1798.140(d)). Update UPDATED and the text whenever
// what we collect, the tools we use, or who we share with changes, and review it at least once a year.
const UPDATED = "December 3, 2026"; // set to the day SAVE_UNSENT_FORMS is turned on
const EMAIL = "contact@valetwastedisposal.com";
const PHONE = "619-324-8875";
const PHONE_HREF = "+16193248875";

export const metadata: Metadata = {
  title: { absolute: "Privacy Notice | Valet Waste Disposal" },
  description: "How Valet Waste Disposal collects, uses and protects information from property managers, residents and website visitors.",
  alternates: { canonical: "/privacy" },
};

const h2 = "mt-10 text-xl md:text-2xl font-bold text-[#1B4F72]";
const p = "mt-3 leading-relaxed text-slate-700";
const ul = "mt-3 list-disc pl-6 space-y-1.5 text-slate-700 leading-relaxed";

export default function PrivacyPage() {
  const email = <a href={`mailto:${EMAIL}`} className="font-semibold text-[#1B4F72] underline underline-offset-2">{EMAIL}</a>;
  const phone = <a href={`tel:${PHONE_HREF}`} className="font-semibold text-[#1B4F72] whitespace-nowrap">{PHONE}</a>;
  return (
    <>
      <div className="bg-white">
        <article className="max-w-3xl mx-auto px-4 py-12 md:py-16">
          <h1 className="text-3xl md:text-4xl font-bold text-[#1B4F72]">Privacy Notice</h1>
          <p className="mt-2 text-sm text-slate-500">Last updated {UPDATED}</p>

          <p className={p}>
            This notice explains how Valet Waste Disposal (&quot;we&quot;, &quot;us&quot;) collects, uses and protects information on
            valetwastedisposal.com and when we provide valet trash service at apartment communities. It covers property managers
            and owners who work with us, residents of the communities we serve, and visitors to our website. We&apos;re a locally
            owned San Diego business.
          </p>
          <p className={`${p} font-semibold`}>We do not sell personal information, and we do not share it for targeted advertising.</p>

          <h2 className={h2}>Information we collect</h2>
          <p className={p}><strong>From property managers and owners</strong>, when you request a quote, contact us or sign an agreement:</p>
          <ul className={ul}>
            <li>Name, email address and phone number</li>
            <li>Your company and role, and the property&apos;s name and address</li>
            <li>Property details you share with us, such as unit count, buildings, trash chutes, dumpster locations and service needs</li>
            <li>Vendor and billing details for your account</li>
          </ul>
          {SAVE_UNSENT_FORMS && (
<p className={p}>
            <strong>Quote forms you start but don&apos;t send.</strong> If you type an email address or phone number into our quote
            form, we save your name, email, phone number and the property address as you type, even if you never press the button to
            send it. We don&apos;t save the message this way.
          </p>
)}
          <p className={p}><strong>When we provide service at a community:</strong></p>
          <ul className={ul}>
            <li>Service records, such as service dates and times, attendant check-in times and the attendant&apos;s location while on the property</li>
            <li>Unit or door numbers serviced, and photos of dumpster pads, compactors and bulky items</li>
            <li>Photos of bins or bags that don&apos;t follow the community&apos;s trash rules, used to document the issue for the property and the resident</li>
            <li>Requests and messages from residents, such as a request for the attendant to come back, and contact details a resident gives us</li>
          </ul>
          <p className={p}>
            Resident contact information comes from residents themselves or from the property when it&apos;s needed to provide
            service. We use it only to provide service at that community.
          </p>
          <p className={p}><strong>Collected automatically</strong> when you visit our website:</p>
          <ul className={ul}>
            <li>Your IP address, browser and device type, the pages you visit, how you got to our site (for example a search engine or a link), and how you interact with pages (clicks, scrolling and taps)</li>
            <li>Cookies and similar technologies, described below</li>
          </ul>
          <p className={p}>
            The app demo on our website uses sample data. We don&apos;t collect payment card numbers on this website.
          </p>

          <h2 className={h2}>How we use information</h2>
          <ul className={ul}>
            <li>To answer quote requests and prepare proposals</li>
            {SAVE_UNSENT_FORMS && <li>To follow up with you if you start a quote request and don&apos;t finish it</li>}
            <li>To provide valet trash service and related services, such as dumpster pad cleanup and bulky item pickup</li>
            <li>To send service reports to the property and to document missed pickups, violations and service issues</li>
            <li>To respond to residents&apos; requests and messages</li>
            <li>To bill for our services and keep business records</li>
            <li>To understand how people find and use our website, and to improve it</li>
            <li>To protect residents, our staff and our business, and to meet legal requirements</li>
          </ul>
          <p className={p}>If we want to use information for a new purpose that isn&apos;t compatible with these, we&apos;ll tell you first.</p>

          <h2 className={h2}>Cookies and analytics</h2>
          <p className={p}>We use these on our website:</p>
          <ul className={ul}>
            <li><strong>HubSpot</strong> cookies, which record the pages you visit. If you fill out our quote form, HubSpot links those visits to your contact record so we can see how you found us.</li>
            <li><strong>Microsoft Clarity</strong>, which records how visitors use our pages (clicks, scrolling and page views) and produces heatmaps and session replays, so we can find and fix problems. Clarity masks text you type into forms.</li>
            <li><strong>Google Analytics</strong>, which uses cookies to count visits and see which pages people view and how they found us.</li>
          </ul>
          <p className={p}>
            You can block or delete cookies in your browser settings. The site still works without them. Our website does not
            currently change its behavior in response to browser &quot;Do Not Track&quot; signals.
          </p>

          <h2 className={h2}>Who we share information with</h2>
          <p className={p}>
            We share service records, reports and violation documentation with the property that hired us. Otherwise we share
            information only with service providers that help us run our business, and only for that purpose:
          </p>
          <ul className={ul}>
            <li><strong>HubSpot</strong>: customer records, forms and website analytics</li>
            <li><strong>Supabase</strong>: our secure database, including a log of quote form submissions{SAVE_UNSENT_FORMS && " and quote forms you start but don't send"}</li>
            <li><strong>Resend</strong>: sending emails, including our own alerts when you fill out {SAVE_UNSENT_FORMS && "or start "}a form</li>
            <li><strong>Hostinger</strong>: website hosting</li>
            <li><strong>Microsoft Clarity</strong> and <strong>Google Analytics</strong>: website analytics</li>
            <li>Our phone and text messaging providers, for calls and texts with you</li>
            <li>Vendor management and billing platforms a property uses to work with vendors, such as RealPage, when the property asks us to</li>
          </ul>
          <p className={p}>
            We may also disclose information if the law requires it, to protect someone&apos;s safety, or as part of a sale or
            transfer of our business, in which case this notice would continue to apply.
          </p>

          <h2 className={h2}>How we protect information</h2>
          <p className={p}>
            We use reasonable security measures for the kind of information we hold. Gate and access codes for properties are
            shared only with our office and the attendants servicing that property. No system is perfectly secure, so please
            contact us right away if you think your information has been misused.
          </p>

          <h2 className={h2}>How long we keep information</h2>
          <p className={p}>
            We keep property and service records for as long as we serve a community, and afterward for as long as reasonably
            needed for billing, records, resolving disputes and legal requirements. Quote requests are kept until you ask us to
            delete them. {SAVE_UNSENT_FORMS && (<>Details from a quote form you start but don&apos;t send are deleted from our database within 31 days, though
            our own alert email about it may be kept longer. You can ask us to delete that too.</>)}{" "} Website analytics data is kept according to the settings of the analytics provider.
          </p>

          <h2 className={h2}>Your choices and requests</h2>
          <p className={p}>You can ask us to:</p>
          <ul className={ul}>
            <li>Tell you what personal information we have about you and give you a copy</li>
            <li>Correct information that&apos;s wrong</li>
            <li>Delete your information, except what we need to keep to provide service or to meet legal requirements</li>
            <li>Stop sending you marketing messages (you can also use the unsubscribe link in any marketing email)</li>
          </ul>
          <p className={p}>
            Email {email} or call or text us at {phone}. We may need to confirm your identity before we act on a request. If
            you&apos;re a resident, some records belong to your property&apos;s management, and we may refer you to them. We
            respond within 45 days, and we won&apos;t treat you differently for making a request.
          </p>

          <h2 className={h2}>Links to other websites</h2>
          <p className={p}>
            Our site links to other websites, including our Doorstep Disposal service for homes and short-term rentals at
            yourdoorstepdisposal.com, which has its own privacy notice. We don&apos;t control other sites, and their own privacy
            policies apply to anything you enter there.
          </p>

          <h2 className={h2}>Children</h2>
          <p className={p}>Our website and services are for adults. We don&apos;t knowingly collect information from children under 16.</p>

          <h2 className={h2}>Changes to this notice</h2>
          <p className={p}>
            If we change this notice, we&apos;ll update the date at the top of this page. If a change is significant, we&apos;ll
            also let the properties we serve know by email.
          </p>

          <h2 className={h2}>Contact us</h2>
          <p className={p}>
            Valet Waste Disposal, San Diego, California
            <br />
            {email} · {phone}
          </p>
          <p className="mt-8 text-sm text-slate-500">
            Looking for Doorstep Disposal&apos;s notice? See the{" "}
            <Link href="https://yourdoorstepdisposal.com/privacy" className="underline underline-offset-2">Doorstep Disposal privacy notice</Link>.
          </p>
        </article>
      </div>
      <Footer />
    </>
  );
}
