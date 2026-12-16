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
  // Extra words after the promo line on this plan's card.
  promoExtra?: string;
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
    // Roll-ins on pickup day, after the hauler has been. Ends at 6 p.m. because the City of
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
      basePrice: 69.99, // Set by Adil 2026-12-11 (was 59.99); $59.99 with the launch promo
      includedBins: 3, // FILL IN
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
      basePrice: 64.99, // Set by Adil 2026-12-11 (was 54.99); $54.99 with the launch promo
      includedBins: 3,
      extraBinPrice: 5,
      billing: "monthly",
      enabled: true,
      badge: "Best value",
      promoExtra: "($120 savings a year)", // $10 x 12 months; set by Adil 2026-11-02
    },
    {
      id: "push_out",
      name: "Push-Out Only",
      blurb: "We roll your trash cans to the curb. You bring them back.",
      includes: ["Cans to the curb the evening before pickup", "Month-to-month billing"],
      basePrice: 35, // FILL IN
      includedBins: 3,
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
      includedBins: 3,
      extraBinPrice: 5,
      billing: "one_time",
      enabled: true,
    },
  ] as Plan[],

  // Launch promo, set by Adil 2026-11-02: $10 a month off monthly plans for the first 50
  // customers who enter the code. The 50-customer limit is tracked by hand, not enforced here.
  promo: {
    enabled: true,
    code: "first50", // compared lowercase; shown to customers as `label`
    label: "First50",
    monthlyOff: 10,
    limit: 50,
  },

  // Set by Adil 2026-12-11: shown with an asterisk on the pricing and Airbnb host pages.
  multiPropertyDiscount: {
    minProperties: 5,
    note: "5 or more properties? You may qualify for an additional discount.",
  },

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
    // Coastal North County: the rest of Oceanside
    "92054", "92057", "92058",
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
    version: "2026-10-26-draft",
    // The terms page carries a draft notice until an attorney has reviewed it.
    attorneyReviewed: false,
  },

  // Card checkout through Stripe at sign-up. On only where NEXT_PUBLIC_RES_PAYMENTS=on (set in
  // .env.local for the sandbox). Off elsewhere: sign-ups are recorded and Adil sets up billing by text.
  // portalUrl is the Stripe customer portal login page, where customers update their card or cancel.
  payments: {
    enabled: process.env.NEXT_PUBLIC_RES_PAYMENTS === "on",
    portalUrl: process.env.NEXT_PUBLIC_STRIPE_PORTAL_URL ?? "",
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

export const enabledPlans = () => residential.plans.filter((p) => p.enabled);

export const planById = (id: string) => residential.plans.find((p) => p.id === id);

const cents = (n: number) => Math.round(n * 100) / 100;

// "$49" or "$49.99".
export const money = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;

export const promoOn = (plan: Plan) => residential.promo.enabled && plan.billing === "monthly";

export const isPromoCode = (code: string | null | undefined) =>
  residential.promo.enabled && (code ?? "").trim().toLowerCase() === residential.promo.code;

// The customer's price. The promo discount applies only when they entered the code.
export function planPrice(plan: Plan, bins: number, code?: string | null) {
  const off = promoOn(plan) && isPromoCode(code) ? residential.promo.monthlyOff : 0;
  return cents(plan.basePrice + Math.max(0, bins - plan.includedBins) * plan.extraBinPrice - off);
}

// The price we advertise: the promo price while the promo runs.
export const advertisedPrice = (plan: Plan) => cents(plan.basePrice - (promoOn(plan) ? residential.promo.monthlyOff : 0));

export const promoLine = (plan: Plan) =>
  `First ${residential.promo.limit} customers get ${money(residential.promo.monthlyOff)} per month off with code ${residential.promo.label}${plan.promoExtra ? ` ${plan.promoExtra}` : ""}`;

export const isServiceZip = (zip: string) =>
  residential.serviceZips.includes(zip.trim().slice(0, 5));

export const quoteRequiredFlags = (flags: string[]) =>
  residential.accessFlags.filter((f) => f.quoteRequired && flags.includes(f.id));

export const sourceLabel = (id: string | null | undefined) =>
  residential.sources.find((s) => s.id === id)?.label ?? id ?? "";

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
    "Terms not attorney-reviewed",
  ];
}
