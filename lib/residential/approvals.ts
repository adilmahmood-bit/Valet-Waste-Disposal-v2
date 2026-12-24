import Stripe from "stripe";
import { money, planById, portalUrlFor, residential } from "@/config/residential";
import { db, must } from "./db";
import { sendEmail } from "./email";
import { livePlans } from "./client-billing";
import { addNote } from "./hubspot";
import { firstServiceFor } from "./holidays";
import { addDays, formatLong } from "./schedule";
import { chargeSignup, findSignupCharges, savedCard } from "./stripe";

// Sign-ups wait here until Adil approves them. Checkout only saves the card; the first charge is
// made by approveSignups(), which runs from the admin Approvals tab and nowhere else.
// res_subscriptions.status: pending_billing (no card yet) -> awaiting_approval (card saved)
// -> approving (charge in progress) -> active / paid, or canceled when declined.
export const AWAITING = "awaiting_approval";
export const APPROVING = "approving";

type Row = {
  id: string;
  address_id: string;
  plan: string;
  price: number;
  status: string;
  start_date: string | null;
  created_at: string;
  stripe_customer_id: string | null;
  stripe_checkout_session_id: string | null;
};
type Address = {
  id: string;
  street: string;
  city: string;
  zip: string;
  trash_day: string;
  bins: number;
  status: string;
  access_flags: string[];
  access_notes: string | null;
  customer: { id: string; name: string; email: string; mobile: string; hubspot_contact_id: string | null };
};
export type ApprovalItem = { row: Row; a: Address };

const full = (a: Address) => `${a.street}, ${a.city} ${a.zip}`;
const perOf = (plan: string) => (planById(plan)?.billing === "monthly" ? " per month" : " one time");
const totalOf = (items: ApprovalItem[]) => Math.round(items.reduce((n, i) => n + Number(i.row.price), 0) * 100) / 100;
const firstName = (i: ApprovalItem) => i.a.customer.name.split(" ")[0];
const bye = `Questions? Call or text ${residential.contact.phone}.\n\nDoorstep Disposal`;

async function withAddresses(rows: Row[]): Promise<ApprovalItem[]> {
  if (!rows.length) return [];
  const addresses = must(
    await db().from("res_addresses").select("*, customer:res_customers(*)").in("id", rows.map((r) => r.address_id)),
  ) as unknown as Address[];
  return rows.flatMap((row) => {
    const a = addresses.find((x) => x.id === row.address_id);
    return a ? [{ row, a }] : [];
  });
}

const itemsById = async (ids: string[]) =>
  withAddresses(ids.length ? (must(await db().from("res_subscriptions").select("*").in("id", ids)) as Row[]) : []);

// Everything waiting on Adil, one group per sign-up, oldest first.
export async function approvalGroups() {
  const rows = must(await db().from("res_subscriptions").select("*").in("status", [AWAITING, APPROVING]).order("created_at")) as Row[];
  const groups = new Map<string, ApprovalItem[]>();
  for (const i of await withAddresses(rows)) {
    const k = i.row.stripe_checkout_session_id ?? i.row.id;
    groups.set(k, [...(groups.get(k) ?? []), i]);
  }
  return [...groups.values()];
}

// Checkout finished: the card is saved and nothing was charged.
export async function cardSaved(session: Stripe.Checkout.Session, rowIds: string[]) {
  const stripeCustomerId = typeof session.customer === "string" ? session.customer : session.customer?.id ?? null;
  const saved = must(
    await db()
      .from("res_subscriptions")
      .update({ status: AWAITING, stripe_customer_id: stripeCustomerId, stripe_checkout_session_id: session.id })
      .in("id", rowIds)
      .eq("status", "pending_billing")
      .select("*"),
  ) as Row[];
  const items = await withAddresses(saved);
  if (!items.length) return;
  const { customer } = items[0].a;
  const plan = planById(items[0].row.plan)?.name ?? items[0].row.plan;
  const list = items.map((i) => `${full(i.a)} (${i.a.bins} cans, ${money(Number(i.row.price))}${perOf(i.row.plan)})`).join("\n");
  const where = items.length > 1 ? `${items.length} properties` : full(items[0].a);

  await sendEmail(
    customer.email,
    "We got your sign-up - Doorstep Disposal",
    `Hi ${firstName(items[0])},\n\nThanks for signing up for ${plan}. Your card is saved and hasn't been charged.\n\n${list}\n\nWe review every property before service starts. Once we approve yours, we'll charge your card ${money(totalOf(items))}${perOf(items[0].row.plan)} and email you your first service date.${items[0].row.plan === "weekly" ? " If we agreed on a free trial, the first charge comes after it." : ""}\n\n${bye}`,
  );
  await sendEmail(
    residential.notifyEmail,
    `Approve this sign-up: ${items.length > 1 ? `${where} (${customer.name})` : where}`,
    `${customer.name} saved a card for ${plan}. Nothing has been charged.\n\n${list}\n\nApprove or decline: https://yourdoorstepdisposal.com/admin/residential/approvals`,
    customer.email,
  );
  if (customer.hubspot_contact_id) {
    await addNote(customer.hubspot_contact_id, `Saved a card for ${plan} at ${items.map((i) => full(i.a)).join("; ")}. Not charged; waiting for approval.`, `address:${items[0].a.id}`).catch(() => {});
  }
}

const claimKey = (id: string) => `approval_${id}`;
const setStatus = async (ids: string[], from: string, to: string) =>
  must(await db().from("res_subscriptions").update({ status: to }).in("id", ids).eq("status", from).select("id")) as { id: string }[];

export type Outcome = { ok: boolean; message: string; customerId?: string };

// The first service: the date from sign-up, or the next pickup we can still make if the approval is late.
const withStart = (items: ApprovalItem[]) =>
  Promise.all(
    items.map(async (i) => {
      const earliest = await firstServiceFor({ trashDay: i.a.trash_day, city: i.a.city, zip: i.a.zip }, residential.startLeadDays);
      return { ...i, start: i.row.start_date && i.row.start_date > earliest ? i.row.start_date : earliest };
    }),
  );

// Charges the saved card for these properties and puts them on the route. The rows are claimed
// first, so a double click or two admins can't charge twice. With `trial`, service starts now and
// Stripe makes the first charge residential.freeTrialDays after the first service.
export async function approveSignups(ids: string[], { trial = false } = {}): Promise<Outcome> {
  const items = await itemsById(ids);
  if (!items.length || items.length !== ids.length) return { ok: false, message: "Pick at least one property." };
  const [first] = items;
  const session = first.row.stripe_checkout_session_id;
  const plan = planById(first.row.plan);
  if (items.some((i) => i.row.status !== AWAITING)) return { ok: false, message: "Those properties aren't waiting for approval any more." };
  if (!session || !plan || items.some((i) => i.row.stripe_checkout_session_id !== session || i.row.plan !== plan.id)) {
    return { ok: false, message: "Those properties aren't from the same sign-up. Nothing was charged." };
  }
  if (trial && plan.id !== "weekly") return { ok: false, message: "The free trial is only for the month-to-month plan. Nothing was charged." };
  if (items.some((i) => i.a.status !== "signed_up")) {
    return { ok: false, message: "One of those properties is no longer marked signed up. Check it on the Customers tab. Nothing was charged." };
  }

  // Everything that can fail without touching money happens before the claim.
  let card: Awaited<ReturnType<typeof savedCard>>;
  try {
    card = await savedCard(session);
  } catch (e) {
    return { ok: false, message: `Couldn't read the saved card: ${(e as Error).message} Nothing was charged.` };
  }
  // Prices Adil quoted aren't in the Stripe price list.
  const quotes = must(await db().from("res_quote_requests").select("address_id").eq("status", "accepted").in("address_id", items.map((i) => i.a.id))) as { address_id: string }[];
  // The whole trial is free for every property, so it runs from the last one to start.
  const firstCharge = trial ? addDays((await withStart(items)).map((i) => i.start).sort().at(-1)!, residential.freeTrialDays) : null;

  const claimed = await setStatus(ids, AWAITING, APPROVING);
  if (claimed.length !== ids.length) {
    if (claimed.length) await setStatus(claimed.map((r) => r.id), APPROVING, AWAITING);
    return { ok: false, message: "Those properties are already being approved." };
  }
  // When the charge started, so checkApproval() doesn't look too soon.
  const at = new Date().toISOString();
  must(await db().from("res_app_state").upsert(ids.map((id) => ({ key: claimKey(id), value: { at }, updated_at: at }))));

  let charge: { subscriptionId: string | null };
  try {
    charge = await chargeSignup({
      ...card,
      plan,
      properties: items.map((i) => ({ rowId: i.row.id, addressId: i.a.id, bins: i.a.bins, price: Number(i.row.price), quoted: quotes.some((q) => q.address_id === i.a.id) ? `${i.a.street}, ${i.a.city}` : undefined })),
      receiptEmail: first.a.customer.email,
      firstCharge,
    });
  } catch (e) {
    // Stripe answered with a refusal: definitely not charged, so it can be approved again. Anything
    // else (a timeout) may have gone through, so it stays claimed until checkApproval() has looked.
    const refused = e instanceof Stripe.errors.StripeCardError || e instanceof Stripe.errors.StripeInvalidRequestError || (e as Error).message.startsWith("No active Stripe price");
    if (!refused) {
      console.error("[approvals] charge result unknown", ids, e);
      return { ok: false, message: "Stripe didn't answer, so the charge may or may not have gone through. Wait a few minutes, then press Check with Stripe." };
    }
    await setStatus(ids, APPROVING, AWAITING);
    return { ok: false, message: `Not charged. ${(e as Error).message}${e instanceof Stripe.errors.StripeCardError && residential.payments.portalUrl ? ` The customer can add another card at ${portalUrlFor([plan.id, ...(await livePlans(first.a.customer.id))])}, then approve again.` : ""}` };
  }
  return finish(items, charge.subscriptionId, firstCharge);
}

// The money is in (or, for a free trial, set to be charged on `firstCharge`): mark the rows, put the addresses on the route and tell the customer.
async function finish(items: ApprovalItem[], subscriptionId: string | null, firstCharge: string | null): Promise<Outcome> {
  const [first] = items;
  const { customer } = first.a;
  const monthly = planById(first.row.plan)?.billing === "monthly";
  const dated = await withStart(items);
  // The rows leave "approving" last and all at once: if anything before that fails, the whole sign-up
  // is still on the Approvals tab and Check with Stripe finishes it.
  for (const i of dated) must(await db().from("res_subscriptions").update({ stripe_subscription_id: subscriptionId, start_date: i.start }).eq("id", i.row.id));
  must(await db().from("res_addresses").update({ status: "active" }).in("id", items.map((i) => i.a.id)));
  must(await db().from("res_subscriptions").update({ status: monthly ? "active" : "paid" }).in("id", items.map((i) => i.row.id)));

  const plan = planById(first.row.plan)?.name ?? first.row.plan;
  const paid = `${money(totalOf(items))}${monthly ? " for your first month" : ""}`;
  const service = dated
    .map((i) => `${full(i.a)}\nCans out the evening of ${formatLong(addDays(i.start, -1))}, back after pickup on ${formatLong(i.start)}. Cans: ${i.a.bins}.`)
    .join("\n\n");
  const plans = [first.row.plan, ...(await livePlans(customer.id).catch(() => []))];
  const annual = plans.includes("annual");
  const portal = residential.payments.portalUrl && monthly
    ? `To update your card${annual ? "" : " or cancel"}, use ${portalUrlFor(plans)} and sign in with this email address.\n`
    : "";
  const charged = firstCharge
    ? `. Your free trial is set up, and we haven't charged your card. On ${formatLong(firstCharge)} we'll charge it ${money(totalOf(items))}, then every month until you cancel. To cancel before then, call or text ${residential.contact.phone} and you won't be charged.`
    : `, and we charged your card ${paid}.`;
  await sendEmail(
    customer.email,
    "You're approved - Doorstep Disposal",
    `Hi ${firstName(first)},\n\nWe approved your ${items.length > 1 ? `${items.length} properties` : "property"} for ${plan}${charged}\n\n${service}\n\n${portal}\n${bye}`,
  );
  if (customer.hubspot_contact_id) {
    await addNote(customer.hubspot_contact_id, `${firstCharge ? `Approved as a free trial. First charge ${money(totalOf(items))} on ${firstCharge}` : `Approved and charged ${paid}`} for ${plan} at ${items.map((i) => full(i.a)).join("; ")}${subscriptionId ? ` (Stripe ${subscriptionId})` : ""}.`, `address:${first.a.id}`).catch(() => {});
  }
  return {
    ok: true,
    message: firstCharge
      ? `Approved as a free trial. Nothing was charged. Stripe charges ${customer.name} ${money(totalOf(items))} on ${formatLong(firstCharge)}; if they cancel before then, cancel their subscription in Stripe.`
      : `Approved. Charged ${customer.name} ${paid}.`,
    customerId: customer.id,
  };
}

// For a charge whose result never came back: asks Stripe, then finishes the approval or puts the
// properties back in the queue. Never charges.
export async function checkApproval(ids: string[]): Promise<Outcome> {
  const items = await itemsById(ids);
  if (!items.length || items.some((i) => i.row.status !== APPROVING)) return { ok: false, message: "Nothing to check there any more." };
  const { row } = items[0];
  if (!row.stripe_customer_id) return { ok: false, message: "No Stripe customer on that sign-up." };
  const states = must(await db().from("res_app_state").select("updated_at").in("key", ids.map(claimKey))) as { updated_at: string }[];
  if (states.some((x) => Date.now() - new Date(x.updated_at).getTime() < 5 * 60_000)) {
    return { ok: false, message: "That charge started under 5 minutes ago. Give it a moment, then check again." };
  }
  const charges = await findSignupCharges(row.stripe_customer_id, ids);
  const charged = new Set(charges.flatMap((c) => c.rowIds));
  let last: Outcome | null = null;
  for (const c of charges) last = await finish(items.filter((i) => c.rowIds.includes(i.row.id)), c.subscriptionId, c.firstCharge);
  const back = ids.filter((id) => !charged.has(id));
  if (back.length) await setStatus(back, APPROVING, AWAITING);
  return last ?? { ok: true, message: "Stripe has no charge for it, so it's back in the queue. Nothing was charged." };
}

// Nothing is charged; the address comes off and the customer is told.
export async function declineSignups(ids: string[]): Promise<Outcome> {
  const items = await itemsById(ids);
  if (!items.length || items.length !== ids.length) return { ok: false, message: "Pick at least one property." };
  const done = await setStatus(ids, AWAITING, "canceled");
  if (!done.length) return { ok: false, message: "Those properties aren't waiting for approval any more." };
  const declined = items.filter((i) => done.some((d) => d.id === i.row.id));
  must(await db().from("res_addresses").update({ status: "cancelled" }).in("id", declined.map((i) => i.a.id)));
  const { customer } = declined[0].a;
  await sendEmail(
    customer.email,
    "About your sign-up - Doorstep Disposal",
    `Hi ${firstName(declined[0])},\n\nThanks for signing up. We aren't able to take on service at:\n${declined.map((i) => full(i.a)).join("\n")}\n\nYour card was not charged for ${declined.length > 1 ? "these properties" : "this property"}.\n\n${bye}`,
  );
  return { ok: true, message: `Declined. ${customer.name} was not charged.`, customerId: customer.id };
}
