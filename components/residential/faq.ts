import { residential, planById, advertisedPrice, money, promoOn } from "@/config/residential";
import { northCountyNames } from "./northCounty";

const { contact, policies } = residential;
const weekly = planById("weekly")!;
const annual = planById("annual")!;
const oneTime = planById("one_time")!;
const askUs = `We're finalizing this. Call or text us at ${contact.phone} for details.`;
const fromPrice = promoOn(weekly)
  ? `From ${money(advertisedPrice(weekly))} a month for up to ${weekly.includedBins} cans with code ${residential.promo.label} (regularly ${money(weekly.basePrice)}).`
  : `From ${money(weekly.basePrice)} a month for up to ${weekly.includedBins} cans.`;

// Answers follow the claims rules: no guarantee, credit or notice period until it's set in config.
export type Faq = {
  q: string;
  a: string;
  // Optional link shown after the answer (not part of the answer text that search engines read).
  link?: { href: string; label: string };
};

// The first four also show on the home page. The first two answer, word for word, questions people
// ask Google and AI assistants ("...takes my trash cans to the curb?", "...North County San Diego").
export const faqs: Faq[] = [
  {
    q: "Is there a service in San Diego that takes my trash cans to the curb?",
    a: `Yes. Doorstep Disposal is a weekly trash can valet for homes in San Diego and North County. The evening before trash day we take your trash, recycling and green waste cans to the curb, and after pickup we bring them back. ${fromPrice}`,
  },
  {
    q: "Do you serve North County San Diego?",
    a: `Yes. In North County we serve ${northCountyNames()}. Check your ZIP code to see if we serve your street.`,
    link: { href: "/residential/north-county", label: "See North County cities and ZIP codes" },
  },
  {
    q: "How much does a trash can valet service cost?",
    a: `Weekly service is ${money(weekly.basePrice)} a month month-to-month, or ${money(annual.basePrice)} a month with a 12-month agreement, for up to ${weekly.includedBins} cans. Our first ${residential.promo.limit} customers get ${money(residential.promo.monthlyOff)} a month off with code ${residential.promo.label}: ${money(advertisedPrice(weekly))} and ${money(advertisedPrice(annual))}. Extra cans are ${money(weekly.extraBinPrice)} each per month. A one-time round trip is ${money(oneTime.basePrice)}.`,
  },
  {
    q: "Is this the same as a bin valet or trash valet service?",
    a: "Yes. Bin valet, trash valet, trash can valet and can-to-curb service all mean the same thing: we take your trash cans to the curb the evening before pickup and bring them back after.",
  },
  {
    q: "Do I need to be home?",
    a: "No. Tell us where your trash cans are kept and add a gate code if you have one. We do the rest whether you're home or not.",
  },
  {
    q: "Can someone take my trash cans to the curb while I'm on vacation?",
    a: "Yes. That's what weekly service does. Your trash cans go out and come back on schedule while you're away.",
  },
  {
    q: "Can I sign up for my parent?",
    a: "Yes. Enter their address and your own phone and email, and choose Senior household as the property type. We'll text you about billing.",
  },
  {
    q: "Do you service Airbnb, Vrbo and other short-term rentals?",
    a: "Yes. Guests don't need to know your trash day. Hosts with more than one property can add each one.",
  },
  {
    q: "What if I have a gate code?",
    a: "Add it when you sign up. Only our office and the person servicing your home can see it.",
  },
  {
    q: "What happens on holiday weeks?",
    a: "We follow your city's holiday collection schedule. If your pickup moves a day, we move with it.",
  },
  {
    q: "Do you come in the rain?",
    a: policies.rain ?? askUs,
  },
  {
    q: "What if I'm away?",
    a: `Text us at ${contact.phone} with your dates and we'll pause or skip your service. Online pause is coming soon.`,
  },
  {
    q: "What if a visit is missed?",
    a: policies.missedVisit ?? askUs,
  },
  {
    q: "Can you handle a steep driveway or stairs?",
    a: "Yes. For steep driveways, stairs or a long walk to the curb, we may quote a custom price. Check the box when you sign up and we'll text you a price.",
  },
  {
    q: "How do I cancel?",
    a: policies.cancellation
      ? `Month-to-month plans can be cancelled anytime by call, text or email. ${policies.cancellation}`
      : `Month-to-month plans: call or text us at ${contact.phone}. Notice period: see the service terms.`,
  },
  {
    q: "Do you take bulky items?",
    a: "Bulky items aren't part of this service. Our bulky item guide covers free pickup and drop-off options in each city.",
    link: { href: "/residential/trash-day#bulky", label: "See the bulky item pickup guide" },
  },
  {
    q: "Are your staff background-checked?",
    a: "Yes.",
  },
];
