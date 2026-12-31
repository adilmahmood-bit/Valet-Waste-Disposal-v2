// Residential bin valet: every price, bin limit, ZIP, day and open policy lives here.
// Values marked FILL IN are placeholders until Adil confirms them. Pages read from this
// file only, so changing a value here changes it everywhere.

export type Weekday = "Mon" | "Tue" | "Wed" | "Thu" | "Fri";

export type AccessFlag = {
  id: string;
  label: string;
  // Sign-ups with a quote-required flag skip instant sign-up and become a quote request.
  quoteRequired: boolean;
};

export type Plan = {
  id: "weekly" | "annual" | "push_out" | "one_time";
  name: string;
  blurb: string;
  includes: string[];
  basePrice: number;
  includedBins: number;
  extraBinPrice: number;
  billing: "monthly" | "one_time";
  enabled: boolean;
  mostPopular?: boolean;
  // Badge on a plan that isn't "Most popular", e.g. "Best value".
  badge?: string;
};

export const residential = {
  // Shows a strip on residential pages listing the FILL IN placeholders, so Adil can
  // react to them in the demo. Turn off before go-live.
  showPlaceholderBanner: false,

  // Shown to customers. No personal name on residential pages.
  contact: {
    phone: "619-324-8875",
    phoneHref: "+16193248875",
    email: "contact@yourdoorstepdisposal.com",
  },

  // Internal: where new sign-up, quote and waitlist alerts go. Never shown on the site.
  notifyEmail: "adil.mahmood@valetwastedisposal.com",

  // Internal: who gets the Monday numbers email (Admin > Metrics), sent at 7 AM Pacific.
  metricsEmails: ["adil.mahmood@valetwastedisposal.com", "adnan.kazmee@valetwastedisposal.com"],

  // Routific: one order per property per trash day, for the evening roll-out (set by Adil
  // 2026-11-19). Roll-ins are not sent. Times are 24-hour, San Diego time.
  routific: {
    rollOutWindow: { start: "16:00", end: "21:00" },
    // Roll-ins on pickup day, after the hauler has been (Saturday pickups on Sunday). Ends at 6 p.m. because the City of
    // San Diego requires carts back in by then (the strictest bring-in rule we serve).
    rollInWindow: { start: "12:00", end: "18:00" },
    // Time at each stop, in seconds: a base plus a little per can.
    stopSeconds: { base: 120, perBin: 30 },
    // Days ahead to keep in Routific. 0 = only today's stops (tonight's roll-outs, today's
    // roll-ins). Set to 0 by Adil 2026-11-30: with 1, tomorrow's roll-out sat in Routific's
    // unscheduled list and got put on today's route (ORD-38, 2640 Chestnut Ave).
    daysAhead: 0,
    // The sync makes one route per day and puts every stop on it (Adil 2026-12-02: separate
    // batches were being routed by hand in Routific and became 4 routes on the wrong date).
    // Hours cover roll-ins (from 12:00) and roll-outs (to 21:00). Start and end at 660 San
    // Mario Dr, Solana Beach (Routific takes coordinates here, not an address).
    route: {
      startTime: "11:30",
      endTime: "21:30",
      depot: { latitude: 33.0048, longitude: -117.24073 },
      driverName: "Adil Mahmood",
      // The order stops are driven in (Adil's map, 2026-12-24): south from Solana Beach near the
      // coast, back up inland, then down the coast to Encinitas. See lib/residential/loop-order.ts.
      loop: [
        { latitude: 32.991, longitude: -117.271 }, // Solana Beach
        { latitude: 32.955, longitude: -117.26 }, // Del Mar
        { latitude: 32.9, longitude: -117.225 }, // Sorrento Valley
        { latitude: 32.84, longitude: -117.24 }, // La Jolla
        { latitude: 32.797, longitude: -117.24 }, // Pacific Beach
        { latitude: 32.75, longitude: -117.185 }, // Old Town, Mission Hills
        { latitude: 32.715, longitude: -117.15 }, // downtown San Diego
        { latitude: 32.675, longitude: -117.1 }, // National City
        { latitude: 32.63, longitude: -117.085 }, // Chula Vista
        { latitude: 32.578, longitude: -117.1 }, // Imperial Beach
        { latitude: 32.57, longitude: -117.06 }, // San Ysidro, the turn back north
        { latitude: 32.66, longitude: -117.02 }, // Bonita
        { latitude: 32.72, longitude: -117.01 }, // Spring Valley
        { latitude: 32.765, longitude: -117.03 }, // La Mesa
        { latitude: 32.84, longitude: -117.02 }, // Santee
        { latitude: 32.96, longitude: -117.04 }, // Poway
        { latitude: 33.115, longitude: -117.08 }, // Escondido
        { latitude: 33.143, longitude: -117.17 }, // San Marcos
        { latitude: 33.2, longitude: -117.24 }, // Vista
        { latitude: 33.19, longitude: -117.36 }, // Oceanside
        { latitude: 33.15, longitude: -117.335 }, // Carlsbad
        { latitude: 33.045, longitude: -117.28 }, // Encinitas
        { latitude: 33.018, longitude: -117.26 }, // Cardiff, back toward the start
      ],
      // Sundays (Adil, 2026-12-25): start in Oceanside, then Vista, Escondido, down inland to San
      // Diego, and back up the coast.
      sundayLoop: [
        { latitude: 33.24, longitude: -117.29 }, // Oceanside, inland
        { latitude: 33.2, longitude: -117.37 }, // Oceanside, coast
        { latitude: 33.15, longitude: -117.335 }, // Carlsbad
        { latitude: 33.2, longitude: -117.24 }, // Vista
        { latitude: 33.143, longitude: -117.17 }, // San Marcos
        { latitude: 33.115, longitude: -117.08 }, // Escondido
        { latitude: 32.96, longitude: -117.04 }, // Poway
        { latitude: 32.84, longitude: -117.02 }, // Santee
        { latitude: 32.765, longitude: -117.03 }, // La Mesa
        { latitude: 32.72, longitude: -117.01 }, // Spring Valley
        { latitude: 32.66, longitude: -117.02 }, // Bonita
        { latitude: 32.57, longitude: -117.06 }, // San Ysidro, the turn back north
        { latitude: 32.578, longitude: -117.1 }, // Imperial Beach
        { latitude: 32.63, longitude: -117.085 }, // Chula Vista
        { latitude: 32.675, longitude: -117.1 }, // National City
        { latitude: 32.715, longitude: -117.15 }, // downtown San Diego
        { latitude: 32.75, longitude: -117.185 }, // Old Town, Mission Hills
        { latitude: 32.797, longitude: -117.24 }, // Pacific Beach
        { latitude: 32.84, longitude: -117.24 }, // La Jolla
        { latitude: 32.9, longitude: -117.225 }, // Sorrento Valley
        { latitude: 32.955, longitude: -117.26 }, // Del Mar
        { latitude: 32.991, longitude: -117.271 }, // Solana Beach
        { latitude: 33.045, longitude: -117.28 }, // Encinitas
      ],
      // How far back along the loop a stop may go when that makes the drive shorter.
      loopSlackKm: 5,
    },
  },

  // Emails to customers when cans go out or come back in. Off until Adil says to start
  // (2026-11-19: "don't send any welcome emails out yet"). Missed visits always alert notifyEmail.
  notifications: {
    visitEmails: false,
  },

  plans: [
    {
      id: "weekly",
      name: "Month-to-Month Term",
      blurb: "Every week, we roll your trash cans to the curb and bring them back in.",
      includes: [
        "Cans to the curb the evening before pickup",
        "Cans back to their spot after pickup",
        "Month-to-month billing",
      ],
      basePrice: 49.99, // Set by Adil 2026-12-22 (was 69.99, or 59.99 with the old First50 code)
      includedBins: 2, // Set by Adil 2026-12-23 (was 3)
      extraBinPrice: 5, // FILL IN: per extra bin, per month
      billing: "monthly",
      enabled: true,
      mostPopular: true,
    },
    {
      id: "annual",
      name: "Annual Agreement",
      blurb: "The same weekly service at a lower monthly rate, with a 12-month agreement.",
      includes: [
        "Cans to the curb the evening before pickup",
        "Cans back to their spot after pickup",
        "12-month agreement, billed monthly",
      ],
      basePrice: 44.99, // Set by Adil 2026-12-22 (was 64.99, or 54.99 with the old First50 code)
      includedBins: 2,
      extraBinPrice: 5,
      billing: "monthly",
      enabled: true,
      badge: "Best value",
    },
    {
      id: "push_out",
      name: "Push-Out Only",
      blurb: "We roll your trash cans to the curb. You bring them back.",
      includes: ["Cans to the curb the evening before pickup", "Month-to-month billing"],
      basePrice: 35, // FILL IN
      includedBins: 2,
      extraBinPrice: 5,
      billing: "monthly",
      enabled: false, // FILL IN: on or off
    },
    {
      id: "one_time",
      name: "One-Time Round Trip",
      blurb: "A single out-and-back visit. No monthly plan.",
      includes: ["Cans out the evening before pickup", "Cans back after pickup"],
      basePrice: 25, // Set by Adil 2026-10-26
      includedBins: 2,
      extraBinPrice: 5,
      billing: "one_time",
      enabled: false, // Taken off the site by Adil 2026-12-22. Kept so old sign-ups still show their plan.
    },
  ] as Plan[],

  // Set by Adil 2026-12-11: shown on the pricing and short-term rental pages.
  multiPropertyDiscount: {
    minProperties: 5,
    note: "5 or more properties? You may qualify for an additional discount.",
  },

  // Referral rewards shown in the customer portal, set by Adil 2026-12-23. Earned once the
  // referred customer's service starts. Not applied automatically:
  // Adil sends the gift card or takes the discount off by hand.
  referral: {
    managers: "Refer a property manager and get a $50 Visa gift card.",
    homes: "Refer a friend and get a $15 discount. Refer a neighbor and get a $25 discount.",
  },

  // How many properties one sign-up (and one card checkout) can hold. More than this goes to call/text.
  maxPropertiesPerSignup: 4,

  // Set by Adil 2026-12-24. Shown on /residential/free-trial; Adil sets each trial up by phone, and it then
  // rolls into a paid plan. The card is saved through the normal sign-up and charged only on approval.
  freeTrial: "two weeks",
  // The same length in days: "Approve as a free trial" makes the first charge this long after the first service.
  freeTrialDays: 14,

  // The AI chat assistant (lib/residential/chatbot.ts). Adil turned it on 2026-12-24. It needs ANTHROPIC_API_KEY on
  // Hostinger; without it the chat only gives the phone number and email. While false it shows only on the local preview.
  chatbot: true,

  bins: { min: 1, max: 8 },

  // Launch ZIPs, set by Adil 2026-10-26 (San Diego and North County). Others go to the waitlist.
  // 2026-11-03: Adil opened all of coastal North County and coastal South County except
  // Imperial Beach (91932 stays out). 2026-11-29: Coronado taken out, so no South County for now.
  serviceZips: [
    "92007", "92008", "92009", "92010", "92011", "92014", "92024", "92025", "92029",
    "92037", "92056", "92064", "92067", "92069", "92075", "92078", "92081",
    "92083", "92091", "92092", "92093", "92096", "92109", "92111", "92117",
    "92121", "92122", "92126", "92127", "92128", "92129", "92130", "92131",
    "92145", "92161",
    // Coastal North County: Oceanside (92058 taken out by Adil 2026-12-30)
    "92054", "92057",
    // Coastal San Diego: Point Loma, Ocean Beach; Bay Park / West Clairemont / east Mission Bay
    "92106", "92107", "92110",
    // Central San Diego, added by Adil 2026-11-03: Downtown, Uptown (Hillcrest, Mission Hills, Bankers Hill), North Park
    "92101", "92103", "92104",
    // Coronado (92118) taken out by Adil 2026-11-29; its city page is archived in cities.ts.
    // National City and Chula Vista were left out on 2026-11-03.
  ],

  // Cities and neighborhoods those ZIPs cover, for page copy and search engines. Keep in step with serviceZips.
  serviceCities: [
    "Oceanside", "Carlsbad", "Encinitas", "Cardiff-by-the-Sea", "Solana Beach", "Del Mar", "Rancho Santa Fe", "La Jolla",
    "Pacific Beach", "Mission Beach", "Mission Bay", "Bay Park", "Ocean Beach", "Point Loma",
    "Downtown San Diego", "Uptown", "Hillcrest", "Mission Hills", "North Park",
    "Carmel Valley", "Clairemont", "Linda Vista", "University City", "Sorrento Valley", "Mira Mesa", "Rancho Peñasquitos",
    "Rancho Bernardo", "Scripps Ranch", "Poway", "Escondido", "San Marcos", "Vista",
  ],

  serviceDays: ["Mon", "Tue", "Wed", "Thu", "Fri"] as Weekday[],

  // First service is the next trash day at least this many days after sign-up.
  startLeadDays: 2,

  accessFlags: [
    { id: "gate_code", label: "Gate code needed", quoteRequired: false },
    { id: "steep_driveway", label: "Steep driveway", quoteRequired: true },
    { id: "stairs", label: "Stairs between cans and curb", quoteRequired: true },
    { id: "long_walk", label: "Long walk to curb (over 50 ft)", quoteRequired: true },
    { id: "pets", label: "Pets in yard", quoteRequired: false },
  ] as AccessFlag[],

  propertyTypes: [
    { id: "homeowner", label: "Homeowner" },
    { id: "senior", label: "Senior household" },
    { id: "str_host", label: "Short-term rental host (Airbnb, Vrbo)" },
    { id: "property_manager", label: "Property manager" },
  ],

  sources: [
    { id: "door", label: "Door knock" },
    { id: "card", label: "Business card" },
    { id: "fb_marketplace", label: "Facebook Marketplace" },
    { id: "nextdoor", label: "Nextdoor" },
    { id: "fb_group", label: "Facebook group" },
    { id: "referral", label: "Referral" },
    { id: "search", label: "Search" },
    { id: "other", label: "Other" },
  ],

  terms: {
    // Draft label and notice removed by Adil 2026-12-22. Change this whenever the terms text changes.
    version: "2026-12-22.2",
  },

  // Card checkout through Stripe at sign-up. On only where NEXT_PUBLIC_RES_PAYMENTS=on (set in
  // .env.local for the sandbox). Off elsewhere: sign-ups are recorded and Adil sets up billing by text.
  // portalUrl is the Stripe customer portal login page, where customers update their card or cancel.
  payments: {
    enabled: process.env.NEXT_PUBLIC_RES_PAYMENTS === "on",
    portalUrl: process.env.NEXT_PUBLIC_STRIPE_PORTAL_URL ?? "",
    // The same page without the cancel button, for annual customers (Adil, 2026-12-22). Made by scripts/stripe-setup.mjs.
    annualPortalUrl: "https://billing.stripe.com/p/login/28EcN4djFdee4WKbJN4ko01",
  },

  // Open policies. null means not decided: pages say so and point to Adil instead of
  // making a promise. Fill these in once set.
  policies: {
    // Set by Adil 2026-10-26: cancel anytime; it takes effect at the next billing month.
    cancellation: "Your cancellation takes effect at the start of your next billing month, and you won't be charged again." as string | null,
    // Set by Adil 2026-11-29.
    missedVisit: "It's extremely unlikely, because we track every visit with photo proof. In the rare event we miss one, we credit that week back to you." as string | null,
    rain: "Yes. We come rain or shine." as string | null, // Set by Adil 2026-10-26
  },
};

export type ResidentialConfig = typeof residential;

export const chatbotOn = residential.chatbot || process.env.NODE_ENV !== "production";

export const enabledPlans = () => residential.plans.filter((p) => p.enabled);

// The Stripe billing page for a customer on these plans: no cancel button if any of them is annual.
export const portalUrlFor = (plans: string[]) =>
  residential.payments.portalUrl && plans.includes("annual") ? residential.payments.annualPortalUrl : residential.payments.portalUrl;

export const planById = (id: string) => residential.plans.find((p) => p.id === id);

const cents = (n: number) => Math.round(n * 100) / 100;

// "$49" or "$49.99".
export const money = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;

// The customer's price for one property.
export function planPrice(plan: Plan, bins: number) {
  return cents(plan.basePrice + Math.max(0, bins - plan.includedBins) * plan.extraBinPrice);
}

export const isServiceZip = (zip: string) =>
  residential.serviceZips.includes(zip.trim().slice(0, 5));

export const quoteRequiredFlags = (flags: string[]) =>
  residential.accessFlags.filter((f) => f.quoteRequired && flags.includes(f.id));

export const sourceLabel = (id: string | null | undefined) =>
  residential.sources.find((s) => s.id === id)?.label ?? id ?? "";

// The referral offer for this customer: rental hosts see the property manager one.
export const referralOffer = (propertyType: string | null | undefined) =>
  ["property_manager", "str_host"].includes(propertyType ?? "") ? residential.referral.managers : residential.referral.homes;

export const propertyTypeLabel = (id: string | null | undefined) =>
  residential.propertyTypes.find((p) => p.id === id)?.label ?? id ?? "";

export const accessFlagLabel = (id: string) =>
  residential.accessFlags.find((f) => f.id === id)?.label ?? id;

// Every value still waiting on a decision, for the demo banner.
export function openDecisions() {
  const weekly = planById("weekly")!;
  const pushOut = planById("push_out")!;
  return [
    `Cans included in the ${money(weekly.basePrice)}/mo plan: ${weekly.includedBins}`,
    `Extra can ${money(weekly.extraBinPrice)}/mo`,
    `Push-out plan ${pushOut.enabled ? "on" : "off"}`,
    "Missed-visit policy",
    residential.payments.enabled ? "Card checkout on (Stripe)" : "Payments off (billing set up by text)",
  ];
}
