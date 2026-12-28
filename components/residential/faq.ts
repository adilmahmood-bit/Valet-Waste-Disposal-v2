import { residential, planById, money } from "@/config/residential";
import { northCountyNames } from "./northCounty";

const { contact, policies } = residential;
const weekly = planById("weekly")!;
const annual = planById("annual")!;
const askUs = `We're finalizing this. Call or text us at ${contact.phone} for details.`;
const fromPrice = `From ${money(weekly.basePrice)} a month for up to ${weekly.includedBins} cans.`;

// Answers follow the claims rules: no guarantee, credit or notice period until it's set in config.
export type Faq = {
  q: string;
  a: string;
  // Optional link shown after the answer (not part of the answer text that search engines read).
  link?: { href: string; label: string };
};

// Also shown on the short-term rental page. Adil's wording, 2026-12-24.
export const reliableFaq: Faq = {
  q: "Are you reliable?",
  a: "Yes, we're reliable because we're locally owned and operated. No gig workers managed from people 3 states over. Photo proof on every visit and if anything goes wrong the owner shows up the same day.",
  link: { href: "/about", label: "About us" },
};

// First question on every city page. Prices come from config, so they can't go out of date.
export const cityCostFaq = (city: string): Faq => ({
  q: `How much does trash can valet cost in ${city}?`,
  a: `${money(weekly.basePrice)} a month month-to-month, or ${money(annual.basePrice)} a month with a 12-month agreement. That covers up to ${weekly.includedBins} cans, typically trash and recycling. Extra cans, green waste included, are ${money(weekly.extraBinPrice)} each per month. Steep driveways, stairs or a long walk to the curb may need a custom price.`,
  link: { href: "/residential/pricing", label: "See plans and pricing" },
});

// Second question on every city page, for people searching "trash can valet near me".
export const nearMeFaq = (city: string): Faq => ({
  q: `Is there a trash can valet near me in ${city}?`,
  a: `Yes. Doorstep Disposal is locally owned and serves ${city} every week. We take your cans to the curb the evening before pickup and bring them back after. Enter your ZIP code at the top of this page to check your street.`,
  link: { href: "#check", label: "Check my address" },
});

// The first two answer, word for word, questions people
// ask Google and AI assistants ("...takes my trash cans to the curb?", "...North County San Diego").
export const faqs: Faq[] = [
  {
    q: "Is there a service in San Diego that takes my trash cans to the curb?",
    a: `Yes. Doorstep Disposal is a weekly trash can valet for homes in San Diego and North County. The evening before trash day we take your cans to the curb, and after pickup we bring them back. ${fromPrice} That's typically trash and recycling. A green waste can counts as an extra can.`,
  },
  {
    q: "Do you serve North County San Diego?",
    a: `Yes. In North County we serve ${northCountyNames()}. Check your ZIP code to see if we serve your street.`,
    link: { href: "/residential/north-county", label: "See North County cities and ZIP codes" },
  },
  {
    q: "How much does a trash can valet service cost?",
    a: `Weekly service is ${money(weekly.basePrice)} a month month-to-month, or ${money(annual.basePrice)} a month with a 12-month agreement, for up to ${weekly.includedBins} cans. Extra cans are ${money(weekly.extraBinPrice)} each per month.`,
  },
  {
    q: "Is there a bin pulling service in San Diego?",
    a: "Yes. Doorstep Disposal pulls your bins to the curb the evening before pickup and brings them back to their spot after the truck comes. We do it every week in San Diego and North County, and you get a photo each time.",
  },
  {
    q: "Is bin-to-curb service the same as a bin valet or trash valet?",
    a: "Yes. Bin-to-curb, can-to-curb, bin pulling, bin valet, trash valet and trash can valet all mean the same thing: we take your trash cans to the curb the evening before pickup and bring them back after.",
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
    a: `Yes. Enter their address and your own phone and email, and choose Senior household as the property type. ${residential.payments.enabled ? "You'll save a card, and we charge it only once we approve the property." : "We'll text you about billing."}`,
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
  reliableFaq,
  {
    q: "What if a visit is missed?",
    a: policies.missedVisit ?? askUs,
  },
  {
    q: "Can you handle a steep driveway or stairs?",
    a: "Yes. For steep driveways, stairs or a long walk to the curb, we may quote a custom price. Check the box when you sign up and we'll text you a price.",
  },
  ...(residential.payments.enabled
    ? [{ q: "When is my card charged?", a: "Not when you sign up. We save your card, review your property, and charge it only once we approve the property. Monthly plans are then charged every month." }]
    : []),
  {
    q: "How do I cancel?",
    a: policies.cancellation
      ? `Month-to-month plans can be cancelled anytime by call, text or email. ${policies.cancellation} The Annual Agreement is a 12-month term.`
      : `Month-to-month plans: call or text us at ${contact.phone}. Notice period: see the service terms.`,
  },
  {
    q: "Do you clean trash cans?",
    a: `Yes, as a monthly or quarterly add-on to our weekly service. It isn't included in the plan price. Call or text us at ${contact.phone} for a quote.`,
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
