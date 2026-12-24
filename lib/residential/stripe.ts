import Stripe from "stripe";
import { money, type Plan } from "@/config/residential";
import { cityHolidayShifts } from "./holidays";
import { addDays, effectivePickup, todaySD, weekStart } from "./schedule";

// Server-only Stripe client. Prices are looked up by the lookup keys that
// scripts/stripe-setup.mjs creates (res_<id>_<cents>, e.g. res_weekly_4999), so the catalog lives in
// Stripe and this file never hardcodes price IDs. The amount is part of the key, so a price change in
// config/residential.ts can never charge the old amount: checkout stops until the script has run.
let client: Stripe | null = null;

export function stripe() {
  if (!client) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error("STRIPE_SECRET_KEY is not set in .env.local");
    client = new Stripe(key);
  }
  return client;
}

const priceCache = new Map<string, string>();

async function priceId(id: string, dollars: number) {
  const lookupKey = `res_${id}_${Math.round(dollars * 100)}`;
  const cached = priceCache.get(lookupKey);
  if (cached) return cached;
  const price = (await stripe().prices.list({ lookup_keys: [lookupKey], active: true, limit: 1 })).data[0];
  if (!price) throw new Error(`No active Stripe price with lookup key ${lookupKey}. Run node scripts/stripe-setup.mjs.`);
  priceCache.set(lookupKey, price.id);
  return price.id;
}

// The Stripe lines for a sign-up: the plan once per property, plus the extra cans of all of them.
// Must add up to planPrice() in config/residential.ts. Throws if a price isn't in Stripe, so call it
// before saving anything.
export async function signupLineItems(plan: Plan, binsPerProperty: number[]) {
  const items = [{ price: await priceId(plan.id, plan.basePrice), quantity: binsPerProperty.length }];
  const extra = binsPerProperty.reduce((n, bins) => n + Math.max(0, bins - plan.includedBins), 0);
  if (extra > 0) items.push({ price: await priceId(plan.billing === "monthly" ? "extra_bin" : "extra_bin_once", plan.extraBinPrice), quantity: extra });
  return items;
}

// One Stripe customer per local customer, stored on res_customers.stripe_customer_id.
export async function ensureStripeCustomer(c: {
  id: string;
  name: string;
  email: string;
  mobile: string;
  stripeCustomerId: string | null;
  address: { street: string; city: string; zip: string };
}) {
  const fields = {
    name: c.name,
    email: c.email,
    phone: c.mobile,
    address: { line1: c.address.street, city: c.address.city, state: "CA", postal_code: c.address.zip, country: "US" },
    metadata: { res_customer_id: c.id },
  };
  if (c.stripeCustomerId) {
    await stripe().customers.update(c.stripeCustomerId, fields);
    return c.stripeCustomerId;
  }
  const created = await stripe().customers.create(fields, { idempotencyKey: `res-customer-${c.id}` });
  return created.id;
}

const randomLetters = (n: number) =>
  Array.from({ length: n }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join("");

// Stripe Checkout for a residential sign-up. It only saves the card: nothing is charged until Adil
// approves the properties (lib/residential/approvals.ts). One checkout covers every property in the
// sign-up. The webhook (app/api/stripe/webhook) finds the rows by the checkout session saved on them.
export async function createCheckout(o: {
  stripeCustomerId: string;
  plan: Plan;
  total: number;
  properties: { addressId: string; subscriptionRowId: string }[];
  origin: string;
  successQuery: URLSearchParams;
}) {
  const { plan, properties } = o;
  const [first] = properties;
  const metadata = {
    res_address_id: first.addressId,
    res_subscription_id: first.subscriptionRowId,
    ...(properties.length > 1 ? { res_address_ids: properties.map((p) => p.addressId).join(",") } : {}),
    res_plan: plan.id,
  };
  const success = new URLSearchParams(o.successQuery);
  success.set("saved", "1");
  // Leaving Checkout keeps the saved sign-up; signing up again for the same address reuses it.
  const cancel = new URLSearchParams(o.successQuery);
  cancel.set("status", "unpaid");
  const term = plan.id === "annual" ? " The Annual Agreement is a 12-month term." : "";

  // No fixed idempotency key: a customer who signs up again for the same property reuses its row, with a new page.
  return stripe().checkout.sessions.create(
    {
      mode: "setup",
      customer: o.stripeCustomerId,
      allowed_payment_method_types: ["card"],
      client_reference_id: first.subscriptionRowId,
      metadata,
      setup_intent_data: { metadata },
      custom_text: { submit: { message: `No charge today. We charge this card ${money(o.total)} once we approve your ${properties.length > 1 ? "properties" : "property"}${plan.billing === "monthly" ? ", then every month" : ""}.${plan.id === "weekly" ? " If we agreed on a free trial, the first charge comes after it." : ""}${term}` } },
      integration_identifier: `res-signup-${randomLetters(8)}`,
      success_url: `${o.origin}/residential/thanks?${success}`,
      cancel_url: `${o.origin}/residential/thanks?${cancel}`,
    },
  );
}

// Closes a card page the customer left, so the same sign-up can't be finished twice. False when they did
// save a card on it (our webhook is just behind).
export async function closeCheckout(sessionId: string) {
  await stripe().checkout.sessions.expire(sessionId).catch(() => {});
  return (await stripe().checkout.sessions.retrieve(sessionId)).status !== "complete";
}

// The customer and card a sign-up checkout saved. If that card was refused and the customer has since
// added another in Stripe's billing settings (which makes it their default), the newer one is used.
export async function savedCard(sessionId: string) {
  const session = await stripe().checkout.sessions.retrieve(sessionId, { expand: ["setup_intent", "customer.invoice_settings.default_payment_method"] });
  const customer = session.customer && typeof session.customer !== "string" && !session.customer.deleted ? session.customer : null;
  const intent = typeof session.setup_intent === "string" ? null : session.setup_intent;
  const card = typeof intent?.payment_method === "string" ? intent.payment_method : intent?.payment_method?.id;
  if (session.mode !== "setup" || !customer || !card) throw new Error("There's no saved card on this sign-up.");
  const newer = customer.invoice_settings.default_payment_method;
  return { customer: customer.id, card: newer && typeof newer !== "string" && newer.type === "card" && newer.created > session.created ? newer.id : card };
}

// Properties Adil gave a custom price aren't in the Stripe catalog, so each gets its own line at its price.
async function quotedLineItems(properties: { rowId: string; addressId: string; price: number; quoted?: string }[]) {
  const items = [];
  for (const p of properties) {
    const product = await stripe().products.create(
      { name: `Trash can valet${p.quoted ? ` for ${p.quoted}` : ""}`, metadata: { res_address_id: p.addressId } },
      { idempotencyKey: `res-quote-product-${p.rowId}` },
    );
    items.push({ quantity: 1, price_data: { currency: "usd", product: product.id, unit_amount: Math.round(p.price * 100), recurring: { interval: "month" as const } } });
  }
  return items;
}

const rowsKey = (ids: string[]) => [...ids].sort().join(",");

// The first charge for approved properties: a subscription for monthly plans, one payment for the
// round trip. Uses the price the customer agreed to at sign-up, even if the price list has changed
// since. Throws without charging if the card is refused.
export async function chargeSignup(o: {
  customer: string;
  card: string;
  plan: Plan;
  // `street` is set when Adil quoted this property its own price.
  properties: { rowId: string; addressId: string; bins: number; price: number; quoted?: string }[];
  receiptEmail: string;
  // Free trial: the first charge waits until this day (YYYY-MM-DD). Monthly plans only.
  firstCharge?: string | null;
}) {
  const { properties } = o;
  const cents = (n: number) => Math.round(n * 100);
  // Plans covered 3 cans until 2026-12-23. A sign-up priced that way is still charged what it agreed to.
  const pricedWith = (included: number) =>
    properties.every((p) => cents(p.price) === cents(o.plan.basePrice + Math.max(0, p.bins - included) * o.plan.extraBinPrice));
  const plan = { ...o.plan, includedBins: [o.plan.includedBins, 3].find(pricedWith) ?? o.plan.includedBins };
  const extraOf = (bins: number) => Math.max(0, bins - plan.includedBins) * plan.extraBinPrice;
  const quoted = properties.some((p) => p.quoted);
  const bases = new Set(properties.map((p) => cents(p.price - extraOf(p.bins))));
  if (bases.size !== 1 && !quoted) throw new Error("No active Stripe price matches these properties; the can count or price changed since sign-up.");
  const basePrice = [...bases][0] / 100;
  const metadata = {
    res_address_id: properties[0].addressId,
    res_address_ids: properties.map((p) => p.addressId).join(","),
    res_subscription_rows: rowsKey(properties.map((p) => p.rowId)),
    res_plan: plan.id,
    ...(plan.id === "annual" ? { commitment_months: "12" } : {}),
  };
  const description = `${plan.name}: ${properties.length} ${properties.length === 1 ? "property" : "properties"}`;

  if (plan.billing !== "monthly") {
    const paid = await stripe().paymentIntents.create({
      amount: properties.reduce((n, p) => n + cents(p.price), 0),
      currency: "usd",
      customer: o.customer,
      payment_method: o.card,
      off_session: true,
      confirm: true,
      receipt_email: o.receiptEmail,
      description,
      metadata,
    });
    if (paid.status !== "succeeded") throw new Error(`Stripe returned "${paid.status}" for the payment.`);
    return { subscriptionId: null };
  }
  const sub = await stripe().subscriptions.create({
    customer: o.customer,
    items: quoted ? await quotedLineItems(properties) : await signupLineItems({ ...plan, basePrice }, properties.map((p) => p.bins)),
    ...(o.firstCharge ? { trial_end: midnightPacific(o.firstCharge) } : {}),
    default_payment_method: o.card,
    off_session: true,
    // A refused card throws and leaves no subscription behind.
    payment_behavior: "error_if_incomplete",
    description,
    metadata,
  });
  return { subscriptionId: sub.id };
}

// Charges already made that cover any of these sign-up rows, with the rows each one covers.
export async function findSignupCharges(customer: string, rowIds: string[]) {
  const covers = (m: Stripe.Metadata) => (m.res_subscription_rows ?? "").split(",").filter((id) => rowIds.includes(id));
  const [subs, payments] = await Promise.all([
    stripe().subscriptions.list({ customer, status: "all", limit: 100 }),
    stripe().paymentIntents.list({ customer, limit: 100 }),
  ]);
  return [
    ...subs.data.filter((x) => ["active", "trialing", "past_due"].includes(x.status)).map((x) => ({
      subscriptionId: x.id as string | null,
      rowIds: covers(x.metadata),
      firstCharge: x.status === "trialing" && x.trial_end ? new Date(x.trial_end * 1000).toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" }) : null,
    })),
    ...payments.data.filter((x) => ["succeeded", "processing"].includes(x.status)).map((x) => ({ subscriptionId: null, rowIds: covers(x.metadata), firstCharge: null })),
  ].filter((c) => c.rowIds.length);
}

// ---------- agreement clients (property managers, hosts) ----------

// The 1st of next month at midnight, San Diego time, as a Unix timestamp: client invoices
// go out on the 1st, with the first one prorated (per the service agreements).
export function nextFirstOfMonth(now = new Date()) {
  const sd = new Date(now.toLocaleString("en-US", { timeZone: "America/Los_Angeles" }));
  const y = sd.getMonth() === 11 ? sd.getFullYear() + 1 : sd.getFullYear();
  const m = (sd.getMonth() + 1) % 12;
  // Midnight Pacific on the 1st: 08:00 UTC in winter, 07:00 UTC in summer.
  for (const h of [8, 7]) {
    const t = new Date(Date.UTC(y, m, 1, h));
    const local = t.toLocaleString("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", hour12: false });
    if (local === "0" || local === "24") return Math.floor(t.getTime() / 1000);
  }
  return Math.floor(Date.UTC(y, m, 1, 8) / 1000);
}

// Midnight San Diego time on a YYYY-MM-DD date, as a Unix timestamp.
export function midnightPacific(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  for (const h of [8, 7]) {
    const t = new Date(Date.UTC(y, m - 1, d, h));
    const local = t.toLocaleString("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", hour12: false });
    if (local === "0" || local === "24") return Math.floor(t.getTime() / 1000);
  }
  return Math.floor(Date.UTC(y, m - 1, d, 8) / 1000);
}

// Lines billed in arrears (res_subscriptions.autopay_from on or after the next 1st): nothing is
// charged up front for them, and autopay's first charge waits until their date. Once that date
// has passed, the property is billed the standard way.
export function deferredLines(lines: ClientLine[], now = new Date()) {
  const next = nextFirstOfMonth(now);
  return lines.filter((l) => l.autopayFrom && midnightPacific(l.autopayFrom) >= next);
}

// Lines paying a month early (res_subscriptions.prepay_month): that full month is charged at
// checkout and autopay starts the 1st after it. Once the month is over, the property is billed
// the standard way, so an old link never charges for a month that has passed.
export function prepaidLines(lines: ClientLine[], now = new Date()) {
  const cutoff = Math.floor(now.getTime() / 1000) + 60;
  return lines.filter((l) => l.prepayMonth && midnightPacific(addMonthsISO(l.prepayMonth, 1)) > cutoff);
}

// What an agreement client's monthly checkout charges now, and when autopay takes over.
export function clientCheckoutPlan(lines: ClientLine[], now = new Date()) {
  const prepaid = prepaidLines(lines, now);
  if (prepaid.length) {
    const month = prepaid[0].prepayMonth!;
    if (prepaid.length < lines.length || prepaid.some((l) => l.prepayMonth !== month)) {
      throw new Error("This link mixes properties that pay different months up front; put them in separate billing groups.");
    }
    const name = monthNameOf(month);
    return {
      anchor: midnightPacific(addMonthsISO(month, 1)),
      charges: prepaid.map((l) => ({ line: l, cents: Math.round(l.monthly * 100), label: serviceLabel(name, l) })),
      prepaidMonth: name as string | null,
    };
  }
  // Properties billed in arrears push autopay's first charge to their date and pay nothing now.
  const deferred = deferredLines(lines, now);
  // If every property starts in a later month, autopay waits for the first of those months.
  const starts = lines.map((l) => l.startDate ?? "").sort();
  const firstStart = !deferred.length && starts[0] ? midnightPacific(`${starts[0].slice(0, 7)}-01`) : 0;
  return {
    anchor: Math.max(nextFirstOfMonth(now), firstStart, ...deferred.map((l) => midnightPacific(l.autopayFrom!))),
    charges: firstMonthCharges(lines.filter((l) => !deferred.includes(l)), now),
    prepaidMonth: null as string | null,
  };
}

// The Stripe payment-method settings that offer bank debit (ACH), so client checkouts can
// pay by bank. Stripe keeps several settings groups; the default one may have ACH off.
async function bankDebitConfig() {
  const configs = (await stripe().paymentMethodConfigurations.list({ limit: 20 })).data;
  const ach = (c: (typeof configs)[number]) => c.active && c.us_bank_account?.available;
  return (configs.find((c) => ach(c) && c.is_default) ?? configs.find(ach))?.id ?? null;
}

export type ClientLine = {
  addressId: string;
  street: string;
  city: string;
  zip: string;
  trashDay: string;
  monthly: number;
  startDate: string | null;
  // A custom first-month amount Adil set (e.g. one week of service); null = prorate by pickups.
  firstMonthCharge?: number | null;
  // First autopay charge for a property billed in arrears (YYYY-MM-DD, the 1st); null = standard.
  autopayFrom?: string | null;
  // A month paid in full at checkout, ahead of time (YYYY-MM-DD, the 1st); null = standard.
  prepayMonth?: string | null;
  // Billed quarterly in advance: the day the first billed quarter starts (YYYY-MM-DD); null = monthly.
  quarterFrom?: string | null;
};

// "YYYY-MM-DD" plus n calendar months (the day is kept, or the month's last day if shorter).
export function addMonthsISO(date: string, n: number) {
  const [y, m, d] = date.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1 + n, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), Math.min(d, last))).toISOString().slice(0, 10);
}

// For quarterly lines: the quarter the checkout pays for and the day autopay takes over (the
// next quarter's start, moved on by whole quarters if the link is paid late).
export function quarterPlan(quarterFrom: string, now = new Date()) {
  let start = quarterFrom;
  let next = addMonthsISO(start, 3);
  while (midnightPacific(next) <= Math.floor(now.getTime() / 1000) + 60) {
    start = next;
    next = addMonthsISO(start, 3);
  }
  return { start, next, anchor: midnightPacific(next) };
}

const monthNameOf = (iso: string) =>
  new Date(`${iso.slice(0, 7)}-15T00:00:00Z`).toLocaleString("en-US", { month: "long", timeZone: "UTC" });

const shortDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

// This month's share for each property, by pickups: the monthly rate times the share of this
// month's weekly pickups on or after its first service day (or today if it has none). E.g. a
// Monday property starting Nov 23 pays 2 of November's 5 Mondays. A holiday shift moves a
// pickup but doesn't add or drop one. A property starting next month or later owes nothing yet.
export function firstMonthCharges(lines: ClientLine[], now = new Date()) {
  const today = todaySD(now);
  const month = today.slice(0, 7);
  const monthName = monthNameOf(month);
  return lines.flatMap((l) => {
    const from = l.startDate ?? today;
    if (from.slice(0, 7) > month) return [];
    // The custom amount is for the month service starts, not for whichever month the link gets paid.
    const custom = l.firstMonthCharge != null && from.slice(0, 7) === month;
    const cents = custom ? Math.round(l.firstMonthCharge! * 100) : monthShare(l, month, from);
    return cents > 0 ? [{ line: l, cents, label: serviceLabel(monthName, l) }] : [];
  });
}

// One property's share of a month (YYYY-MM), in cents, by its pickups on or after `from`.
function monthShare(l: ClientLine, month: string, from: string) {
  const shifts = cityHolidayShifts(l.city, Number(month.slice(0, 4)));
  // Every week whose regular trash day falls in this month, and where that week's pickup lands.
  const pickups: string[] = [];
  for (let w = weekStart(`${month}-01`); w.slice(0, 7) <= month; w = addDays(w, 7)) {
    if (effectivePickup(l.trashDay, l.zip, w, []).slice(0, 7) === month) pickups.push(effectivePickup(l.trashDay, l.zip, w, shifts));
  }
  return pickups.length ? Math.round((l.monthly * 100 * pickups.filter((p) => p >= from).length) / pickups.length) : 0;
}

// Autopay bills every property in full from its first charge. A property whose service starts after
// that gets back the pickups it won't have: any whole months before it starts, and the first part of
// the month it starts in (or, with a custom first month, the difference).
export function startCredits(lines: ClientLine[], anchor: number) {
  const first = new Date(anchor * 1000).toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
  return lines.flatMap((l) => {
    if (!l.startDate || l.startDate <= first) return [];
    const full = Math.round(l.monthly * 100);
    const startMonth = l.startDate.slice(0, 7);
    let cents = full - (l.firstMonthCharge != null ? Math.round(l.firstMonthCharge * 100) : monthShare(l, startMonth, l.startDate));
    for (let m = first; m.slice(0, 7) < startMonth; m = addMonthsISO(m, 1)) cents += full;
    return cents ? [{ line: l, cents }] : [];
  });
}

// What a client sees on a Stripe line: the month and the property, never a weekly breakdown.
const serviceLabel = (period: string, l: { street: string; city: string }) => `Valet Trash service for ${period} for ${l.street}, ${l.city}`;

const usd = (cents: number) => `$${(cents / 100).toFixed(2)}`;

// Stripe Checkout for an agreement client. The page is a plain payment for this month's share
// (counted from each property's first service day, not from the day they pay) that also saves
// their bank account or card. After they pay, the webhook calls startClientSubscription, which
// charges the full monthly rate on the 1st from then on. (A subscription-mode Checkout would
// show the gap until the 1st as "X days free", which isn't the deal.) If nothing is owed this
// month, the page only saves the payment method.
export async function createClientCheckout(o: {
  customerId: string;
  stripeCustomerId: string;
  lines: ClientLine[];
  returnUrl: string;
}) {
  if (!o.lines.length) throw new Error("No active properties with a monthly rate to bill.");
  const quarterly = o.lines.filter((l) => l.quarterFrom);
  if (quarterly.length) return createQuarterlyCheckout(o);
  const { anchor, charges, prepaidMonth } = clientCheckoutPlan(o.lines);
  const metadata = {
    res_kind: "client",
    res_customer_id: o.customerId,
    res_address_ids: o.lines.map((l) => l.addressId).join(","),
    res_anchor: String(anchor),
    ...(prepaidMonth ? { res_prepaid_month: prepaidMonth } : {}),
  };
  const monthly = o.lines.reduce((n, l) => n + Math.round(l.monthly * 100), 0);
  const first = new Date(anchor * 1000).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "America/Los_Angeles" });
  const what = `${o.lines.length} ${o.lines.length === 1 ? "property" : "properties"}`;
  const description = `Valet Trash service, ${what}`;
  const pmConfig = await bankDebitConfig();
  const common = {
    ...(pmConfig ? { payment_method_configuration: pmConfig } : {}),
    customer: o.stripeCustomerId,
    client_reference_id: o.customerId,
    metadata,
    customer_update: { address: "auto" as const, name: "auto" as const },
    custom_text: {
      submit: { message: `Autopay: ${usd(monthly)} a month for ${what} is charged on the 1st of each month to the bank account or card you use here, starting ${first}.${startCredits(o.lines, anchor).length ? " Your first charge only covers pickups from your first service day." : ""}` },
    },
    success_url: `${o.returnUrl}${o.returnUrl.includes("?") ? "&" : "?"}autopay=done`,
    cancel_url: o.returnUrl,
  };
  if (!charges.length) {
    return stripe().checkout.sessions.create({ ...common, mode: "setup", currency: "usd", setup_intent_data: { description, metadata } });
  }
  return stripe().checkout.sessions.create({
    ...common,
    mode: "payment",
    line_items: charges.map((c) => ({
      quantity: 1,
      price_data: { currency: "usd", unit_amount: c.cents, product_data: { name: c.label } },
    })),
    payment_intent_data: { setup_future_usage: "off_session", description, metadata },
    invoice_creation: { enabled: true, invoice_data: { description, metadata } },
  });
}

// Quarterly clients: the checkout charges the current quarter (3 months of the monthly rate per
// property) and saves the payment method; the webhook then starts a subscription that charges
// every 3 months from the next quarter's start. All lines in one link must share a quarter.
async function createQuarterlyCheckout(o: { customerId: string; stripeCustomerId: string; lines: ClientLine[]; returnUrl: string }) {
  if (o.lines.some((l) => !l.quarterFrom)) throw new Error("This link mixes monthly and quarterly properties; put them in separate billing groups.");
  if (new Set(o.lines.map((l) => l.quarterFrom)).size > 1) throw new Error("These properties start their quarters on different days; put them in separate billing groups.");
  const plan = quarterPlan(o.lines[0].quarterFrom!);
  const metadata = {
    res_kind: "client",
    res_customer_id: o.customerId,
    res_address_ids: o.lines.map((l) => l.addressId).join(","),
    res_anchor: String(plan.anchor),
    res_interval: "quarter",
  };
  const quarterCents = o.lines.reduce((n, l) => n + Math.round(l.monthly * 300), 0);
  const what = `${o.lines.length} ${o.lines.length === 1 ? "property" : "properties"}`;
  const description = `Valet Trash service, ${what}, billed quarterly`;
  const lastDay = new Date(`${plan.next}T00:00:00Z`);
  lastDay.setUTCDate(lastDay.getUTCDate() - 1);
  const through = lastDay.toISOString().slice(0, 10);
  const pmConfig = await bankDebitConfig();
  return stripe().checkout.sessions.create({
    ...(pmConfig ? { payment_method_configuration: pmConfig } : {}),
    customer: o.stripeCustomerId,
    client_reference_id: o.customerId,
    metadata,
    customer_update: { address: "auto" as const, name: "auto" as const },
    custom_text: {
      submit: { message: `Autopay: ${usd(quarterCents)} every 3 months for ${what} is charged to the bank account or card you use here, starting ${shortDate(plan.next)}.` },
    },
    success_url: `${o.returnUrl}${o.returnUrl.includes("?") ? "&" : "?"}autopay=done`,
    cancel_url: o.returnUrl,
    mode: "payment",
    line_items: o.lines.map((l) => ({
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: Math.round(l.monthly * 300),
        product_data: { name: serviceLabel(`3 months (${shortDate(plan.start)} to ${shortDate(through)})`, l) },
      },
    })),
    payment_intent_data: { setup_future_usage: "off_session", description, metadata },
    invoice_creation: { enabled: true, invoice_data: { description, metadata } },
  });
}

// When a client subscription first charges. Stripe rejects a billing_cycle_anchor more than one
// billing period away (e.g. January paid in December, autopay from February 1), so a start that
// far out is a free period ending that day (trial_end), which then becomes the billing day. The
// shortest month is 28 days, so anything within that per month of the period is always allowed.
// Measured from when the checkout was made, so a webhook retry days later decides the same way.
export function firstChargeTiming(anchor: number, months: number, checkoutCreated: number) {
  const far = anchor - checkoutCreated > months * 28 * 86400;
  return far ? { trial_end: anchor } : { billing_cycle_anchor: anchor };
}

// After a client's checkout: put the saved bank account or card on a monthly subscription, one
// item per property at its rate, first charged on the 1st (the anchor saved on the checkout).
// Returns null while the payment method isn't usable yet (a bank account still being verified);
// the webhook tries again when the payment clears.
export async function startClientSubscription(session: Stripe.Checkout.Session, lines: ClientLine[]) {
  const customer = typeof session.customer === "string" ? session.customer : session.customer?.id;
  if (!customer || !lines.length) return null;
  const intentId = (x: string | { id: string } | null) => (typeof x === "string" ? x : x?.id ?? null);
  const setupId = intentId(session.setup_intent);
  const paymentId = intentId(session.payment_intent);
  const intent = setupId ? await stripe().setupIntents.retrieve(setupId) : paymentId ? await stripe().paymentIntents.retrieve(paymentId) : null;
  const pmId = intentId(intent?.payment_method ?? null);
  if (!pmId) return null;
  const pm = await stripe().paymentMethods.retrieve(pmId);
  if (intentId(pm.customer) !== customer) return null;

  await stripe().customers.update(customer, { invoice_settings: { default_payment_method: pmId } });
  const quarterly = session.metadata?.res_interval === "quarter";
  const items = [];
  for (const l of lines) {
    const product = await stripe().products.create(
      { name: `Valet Trash service for ${l.street}, ${l.city}`, metadata: { res_address_id: l.addressId } },
      { idempotencyKey: `res-product-${session.id}-${l.addressId}` },
    );
    items.push({
      quantity: 1,
      price_data: {
        currency: "usd",
        product: product.id,
        unit_amount: Math.round(l.monthly * (quarterly ? 300 : 100)),
        recurring: { interval: "month" as const, interval_count: quarterly ? 3 : 1 },
      },
    });
  }
  // Normally the 1st after the link was made. If that's already passed (paid late), start now
  // and prorate the rest of this month instead.
  const anchor = Number(session.metadata?.res_anchor);
  const onTime = anchor > Math.floor(Date.now() / 1000) + 60;
  // A quarterly checkout already paid the current quarter; if its anchor passed before the
  // payment cleared, start at the next quarter after now instead (never prorate a quarter).
  const quarterAnchor = () => {
    let next = new Date(anchor * 1000).toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
    while (midnightPacific(next) <= Math.floor(Date.now() / 1000) + 60) next = addMonthsISO(next, 3);
    return midnightPacific(next);
  };
  // Paid late, a monthly plan starts now and is always within a month of the next 1st.
  const timing =
    onTime || quarterly
      ? firstChargeTiming(onTime ? anchor : quarterAnchor(), quarterly ? 3 : 1, session.created)
      : { billing_cycle_anchor: nextFirstOfMonth() };
  const trial = "trial_end" in timing;
  // Paid late, and a property hasn't started yet: prorating by days would bill it before it starts,
  // so the rest of this month is added by pickups instead.
  const byPickups = !onTime && !quarterly && lines.some((l) => l.startDate && l.startDate > todaySD());
  const sub = await stripe().subscriptions.create(
    {
      customer,
      items,
      default_payment_method: pmId,
      ...timing,
      proration_behavior: onTime || quarterly || byPickups ? "none" : "create_prorations",
      description: `Valet Trash service, ${lines.length} ${lines.length === 1 ? "property" : "properties"}${quarterly ? ", billed quarterly" : ""}`,
      metadata: { res_kind: "client", res_customer_id: session.metadata?.res_customer_id ?? "", res_address_ids: lines.map((l) => l.addressId).join(",") },
    },
    // Its own key for the free-period form: Stripe refuses a key reused with different parameters.
    { idempotencyKey: `res-clientsub-${trial ? "trial-" : ""}${session.id}` },
  );
  if (quarterly) return sub;
  // These wait for the subscription's next invoice. If they come to more than it, Stripe keeps the
  // rest as credit for the one after.
  const adjust = [
    ...(byPickups ? firstMonthCharges(lines).map((c) => ({ kind: "share", line: c.line, amount: c.cents, description: c.label })) : []),
    ...startCredits(lines, "trial_end" in timing ? timing.trial_end! : timing.billing_cycle_anchor!).map((c) => ({
      kind: "credit",
      line: c.line,
      amount: -c.cents,
      description: `${c.line.street}, ${c.line.city}: service starts ${shortDate(c.line.startDate!)}`,
    })),
  ];
  for (const a of adjust) {
    await stripe().invoiceItems.create(
      { customer, subscription: sub.id, currency: "usd", amount: a.amount, description: a.description },
      { idempotencyKey: `res-${a.kind}-${session.id}-${a.line.addressId}` },
    );
  }
  return sub;
}
