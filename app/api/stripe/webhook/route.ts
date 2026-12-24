import type Stripe from "stripe";
import { after } from "next/server";
import { residential, money, planById, portalUrlFor } from "@/config/residential";
import { db, must } from "@/lib/residential/db";
import { startClientSubscription, stripe } from "@/lib/residential/stripe";
import { linesForAddresses, livePlans } from "@/lib/residential/client-billing";
import { routificConfigured } from "@/lib/residential/routific";
import { syncRoutific } from "@/lib/residential/routific-sync";
import { sendEmail } from "@/lib/residential/email";
import { addNote } from "@/lib/residential/hubspot";
import { addDays, formatLong } from "@/lib/residential/schedule";
import { cardSaved } from "@/lib/residential/approvals";

// Stripe webhook for residential billing. Point a Stripe webhook endpoint at
// /api/stripe/webhook with the events handled below, and put its signing secret in
// STRIPE_WEBHOOK_SECRET. Locally: stripe listen --forward-to localhost:3000/api/stripe/webhook

type SubRow = { id: string; address_id: string; plan: string; price: number; status: string; start_date: string | null };

const dashboard = (path: string) => `https://dashboard.stripe.com/${process.env.STRIPE_SECRET_KEY?.includes("_test_") ? "test/" : ""}${path}`;

// The local rows a sign-up checkout paid for: every row saved with this session, or (if saving the
// session id failed) the properties named in its metadata.
async function subRowsForCheckout(session: Stripe.Checkout.Session) {
  const rows = must(await db().from("res_subscriptions").select("*").eq("stripe_checkout_session_id", session.id)) as SubRow[];
  if (rows.length) return rows;
  const ids = (session.metadata?.res_address_ids ?? session.metadata?.res_address_id ?? "").split(",").filter(Boolean);
  if (ids.length) return must(await db().from("res_subscriptions").select("*").in("address_id", ids)) as SubRow[];
  if (!session.client_reference_id) return [];
  return must(await db().from("res_subscriptions").select("*").eq("id", session.client_reference_id)) as SubRow[];
}

async function addressAndCustomer(addressId: string) {
  return must(
    await db().from("res_addresses").select("id, street, city, zip, bins, customer:res_customers(id, name, email, hubspot_contact_id)").eq("id", addressId).single(),
  ) as unknown as {
    id: string;
    street: string;
    city: string;
    zip: string;
    bins: number;
    customer: { id: string; name: string; email: string; hubspot_contact_id: string | null };
  };
}

// A sign-up checkout finished. Since 2026-12-22 it only saves the card and Adil approves the charge.
// The rest handles checkouts opened before that, which took the payment themselves (cards are paid at once; bank debits arrive later
// through checkout.session.async_payment_succeeded).
async function checkoutPaid(session: Stripe.Checkout.Session) {
  if (session.metadata?.res_kind === "client") return clientCheckoutPaid(session);
  if (session.mode === "setup") {
    const ids = (await subRowsForCheckout(session)).filter((r) => r.status === "pending_billing").map((r) => r.id);
    return ids.length ? cardSaved(session, ids) : undefined;
  }
  if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") return;
  const rows = (await subRowsForCheckout(session)).filter((r) => r.status === "pending_billing");
  if (!rows.length) return;

  const stripeSubscriptionId = typeof session.subscription === "string" ? session.subscription : session.subscription?.id ?? null;
  const stripeCustomerId = typeof session.customer === "string" ? session.customer : session.customer?.id ?? null;
  const status = session.mode === "subscription" ? "active" : "paid";
  must(
    await db()
      .from("res_subscriptions")
      .update({ status, stripe_subscription_id: stripeSubscriptionId, stripe_customer_id: stripeCustomerId })
      .in("id", rows.map((r) => r.id)),
  );

  const props = await Promise.all(rows.map(async (row) => ({ row, a: await addressAndCustomer(row.address_id) })));
  const { customer } = props[0].a;
  const many = props.length > 1;
  const fullOf = (a: (typeof props)[number]["a"]) => `${a.street}, ${a.city} ${a.zip}`;
  const plan = planById(rows[0].plan)?.name ?? rows[0].plan;
  const paid = money((session.amount_total ?? 0) / 100);
  const first = customer.name.split(" ")[0];
  const service = props
    .map(({ row, a }) =>
      [
        ...(many ? [fullOf(a)] : []),
        ...(row.start_date ? [`First service: cans out the evening of ${formatLong(addDays(row.start_date, -1))}, back after pickup on ${formatLong(row.start_date)}.`] : []),
        `Cans: ${a.bins}`,
      ].join("\n"),
    )
    .join("\n\n");
  const plans = [...rows.map((r) => r.plan), ...(await livePlans(customer.id))];
  const portal = residential.payments.portalUrl
    ? `To update your card${plans.includes("annual") ? "" : " or cancel"}, use ${portalUrlFor(plans)} and sign in with this email address.\n`
    : "";
  const where = many ? `${props.length} properties` : fullOf(props[0].a);

  await sendEmail(
    customer.email,
    "You're signed up - Doorstep Disposal",
    `Hi ${first},\n\nYou're signed up for ${plan} at ${where}, and your payment of ${paid} went through. Stripe emails your receipt separately.\n\n${service}\n${many ? "\n" : ""}${portal}\nQuestions? Call or text ${residential.contact.phone}.\n\nDoorstep Disposal`,
  );
  await sendEmail(
    residential.notifyEmail,
    `Paid: ${many ? `${where} (${customer.name})` : where}`,
    `${customer.name} paid ${paid} for ${plan}:\n${props.map(({ row, a }) => `${fullOf(a)} (${a.bins} cans)${row.start_date ? `, first service ${row.start_date}` : ""}`).join("\n")}\n\nStripe: ${dashboard(stripeSubscriptionId ? `subscriptions/${stripeSubscriptionId}` : `customers/${stripeCustomerId}`)}`,
    customer.email,
  );
  if (customer.hubspot_contact_id) {
    await addNote(customer.hubspot_contact_id, `Paid ${paid} by card for ${plan} at ${props.map(({ a }) => fullOf(a)).join("; ")} (Stripe ${stripeSubscriptionId ?? session.id}).`, `address:${props[0].a.id}`).catch(() => {});
  }
}

// An agreement client finished the autopay checkout: start their monthly subscription on the
// bank account or card they just saved, and link it to every property in it. Stripe emails
// them the receipt; we only alert Adil. Runs on checkout completion and again when a bank
// payment clears (in case the bank account wasn't usable yet the first time).
async function clientCheckoutPaid(session: Stripe.Checkout.Session) {
  const customerId = session.metadata?.res_customer_id;
  const addressIds = (session.metadata?.res_address_ids ?? "").split(",").filter(Boolean);
  if (!customerId || !addressIds.length) return;
  let stripeSubscriptionId = typeof session.subscription === "string" ? session.subscription : session.subscription?.id ?? null;
  const stripeCustomerId = typeof session.customer === "string" ? session.customer : session.customer?.id ?? null;
  if (session.mode === "subscription") {
    // Links made before 2026-11-21 (subscription-mode checkout).
    if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") return;
  } else {
    const billed = must(
      await db()
        .from("res_subscriptions")
        .select("id, stripe_checkout_session_id")
        .in("address_id", addressIds)
        .not("stripe_subscription_id", "is", null)
        .not("status", "in", "(canceled,incomplete_expired)"), // a returning customer's old subscription
    ) as { id: string; stripe_checkout_session_id: string | null }[];
    // This same checkout already started their autopay: a bank payment clearing days after
    // checkout.session.completed. Nothing to do, and it is not a double payment.
    if (billed.length && billed.every((r) => r.stripe_checkout_session_id === session.id)) return;
    if (billed.length) {
      // Already on autopay from another checkout (e.g. an emailed link and the portal button).
      // This one may still have charged a first month, so Adil checks and refunds it if needed.
      // Only once the money is in (a card at checkout, a bank debit when it clears), so it alerts once.
      if (session.payment_status === "paid" && (session.amount_total ?? 0) > 0) {
        const c = must(await db().from("res_customers").select("name").eq("id", customerId).single()) as { name: string };
        await moneyAlert(
          `Possible double payment: ${c.name}`,
          `${c.name} paid ${money((session.amount_total ?? 0) / 100)} on a second autopay checkout, but those properties were already on autopay. No second subscription was made. Check whether this month was paid twice and refund this payment if so.`,
          `checkout/sessions/${session.id}`,
        );
      }
      return;
    }
    const sub = await startClientSubscription(session, await linesForAddresses(customerId, addressIds));
    if (!sub) return session.mode === "setup" ? bankNotReady(session, customerId) : undefined;
    stripeSubscriptionId = sub.id;
  }
  const clearing = session.mode === "payment" && session.payment_status !== "paid";
  must(await db().from("res_customers").update({ stripe_customer_id: stripeCustomerId }).eq("id", customerId));
  must(
    await db()
      .from("res_subscriptions")
      .update({ status: "active", stripe_subscription_id: stripeSubscriptionId, stripe_customer_id: stripeCustomerId, stripe_checkout_session_id: session.id })
      .in("address_id", addressIds),
  );
  const c = must(await db().from("res_customers").select("name, email").eq("id", customerId).single()) as { name: string; email: string };
  await sendEmail(
    residential.notifyEmail,
    `Autopay set up: ${c.name}`,
    `${c.name} set up autopay for ${addressIds.length} ${addressIds.length === 1 ? "property" : "properties"} and ${clearing ? "made a bank payment of" : "paid"} ${money((session.amount_total ?? 0) / 100)} for ${session.metadata?.res_prepaid_month ? `${session.metadata.res_prepaid_month}, paid early` : "this month (from each first service day)"}${clearing ? ", which clears in a few business days" : ""}. Stripe charges them on the 1st ${session.metadata?.res_prepaid_month ? `of each month after ${session.metadata.res_prepaid_month}` : "from now on"}.\n\nStripe: ${dashboard(stripeSubscriptionId ? `subscriptions/${stripeSubscriptionId}` : `customers/${stripeCustomerId}`)}`,
    c.email,
  );
}

// Nothing was due at checkout and the bank account they typed in still has to be verified. No payment
// will come along to try again with, so this remembers the checkout for setupSucceeded and tells Adil.
const bankWaitKey = (setupIntentId: string) => `bank_wait_${setupIntentId}`;
const idOf = (x: string | { id: string } | null) => (typeof x === "string" ? x : x?.id ?? null);

async function bankNotReady(session: Stripe.Checkout.Session, customerId: string) {
  const setupId = idOf(session.setup_intent);
  if (setupId) must(await db().from("res_app_state").upsert({ key: bankWaitKey(setupId), value: { session: session.id }, updated_at: new Date().toISOString() }));
  const c = must(await db().from("res_customers").select("name").eq("id", customerId).single()) as { name: string };
  await moneyAlert(
    `Autopay not started yet: ${c.name}`,
    `${c.name} entered a bank account for autopay, but the bank hasn't verified it yet, so nothing is set to charge. It usually takes 1 to 2 business days, and Stripe emails them what to do. You'll get an "Autopay set up" email when it starts. If you don't, check with them or make a new link on the Billing tab.`,
    `customers/${idOf(session.customer)}`,
  );
}

// The bank account was verified: start the autopay that was waiting for it.
async function setupSucceeded(intent: Stripe.SetupIntent) {
  const key = bankWaitKey(intent.id);
  const wait = must(await db().from("res_app_state").select("value").eq("key", key).maybeSingle()) as { value: { session: string } } | null;
  if (!wait) return; // a card, or a bank verified on the spot: checkout.session.completed handled it
  await clientCheckoutPaid(await stripe().checkout.sessions.retrieve(wait.value.session));
  must(await db().from("res_app_state").delete().eq("key", key));
}

// All local rows on one Stripe subscription (a client's subscription covers several properties).
async function subRowsFor(stripeSubscriptionId: string | null) {
  if (!stripeSubscriptionId) return [] as SubRow[];
  return must(await db().from("res_subscriptions").select("*").eq("stripe_subscription_id", stripeSubscriptionId)) as SubRow[];
}

async function subscriptionChanged(sub: Stripe.Subscription) {
  const rows = await subRowsFor(sub.id);
  if (!rows.length) return;
  // Client subscriptions sit in "trialing" until the 1st (this month is paid up front), which is active here.
  const status = sub.status === "trialing" ? "active" : sub.status;
  const ended = sub.status === "canceled" && rows.some((r) => r.status !== "canceled");
  // Addresses first: if this fails partway, the rows still say it hasn't ended, so Stripe's retry does it all.
  if (ended) must(await db().from("res_addresses").update({ status: "cancelled" }).in("id", rows.map((r) => r.address_id)));
  must(await db().from("res_subscriptions").update({ status }).eq("stripe_subscription_id", sub.id));
  if (ended) {
    // Takes tonight's stops off the driver's route.
    if (routificConfigured()) after(() => syncRoutific().catch((e) => console.error("[stripe:webhook] Routific sync failed", e)));
    const a = await addressAndCustomer(rows[0].address_id);
    const where = rows.length === 1 ? `${a.street}, ${a.city} ${a.zip}` : `${rows.length} properties`;
    await sendEmail(
      residential.notifyEmail,
      `Cancelled: ${where} (${a.customer.name})`,
      `${a.customer.name}'s Stripe subscription ended, so ${rows.length === 1 ? "the address is" : "those addresses are"} now cancelled and off the route.\n\n${dashboard(`subscriptions/${sub.id}`)}`,
      a.customer.email,
    );
  }
}

// A customer pressed cancel (or took it back) on Stripe's billing page. The plan runs to the end of
// the paid month, so this tells Adil now; subscriptionChanged emails again when it actually ends.
// Stripe marks it with cancel_at_period_end or cancel_at, depending on the subscription.
async function cancelScheduleChanged(sub: Stripe.Subscription, before: Partial<Stripe.Subscription> | undefined) {
  if (!before || !("cancel_at_period_end" in before || "cancel_at" in before) || sub.status === "canceled") return;
  const wasSet = !!(before.cancel_at_period_end ?? false) || !!(before.cancel_at ?? false);
  const isSet = sub.cancel_at_period_end || !!sub.cancel_at;
  if (wasSet === isSet) return;
  const rows = await subRowsFor(sub.id);
  if (!rows.length) return;
  const props = await Promise.all(rows.map((r) => addressAndCustomer(r.address_id)));
  const { customer } = props[0];
  const list = props.map((a) => `${a.street}, ${a.city} ${a.zip}`).join("\n");
  const link = dashboard(`subscriptions/${sub.id}`);
  if (!isSet) {
    await sendEmail(residential.notifyEmail, `Staying after all: ${customer.name}`, `${customer.name}'s plan is no longer set to cancel. It keeps renewing.\n\n${list}\n\nStripe: ${link}`, customer.email);
    return;
  }
  const end = sub.cancel_at ?? sub.items.data[0]?.current_period_end;
  const ends = end ? formatLong(new Date(end * 1000).toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" })) : "the end of the paid month";
  const annual = rows.some((r) => r.plan === "annual");
  const { feedback, comment } = sub.cancellation_details ?? {};
  await sendEmail(
    residential.notifyEmail,
    `Cancelling${annual ? " (annual plan)" : ""}: ${customer.name}`,
    `${customer.name} set their ${planById(rows[0].plan)?.name ?? rows[0].plan} to cancel. It ends ${ends}. Until then ${rows.length === 1 ? "the property stays" : "the properties stay"} on the route.\n\n${list}\n\n${feedback ? `Reason: ${feedback.replace(/_/g, " ")}\n` : ""}${comment ? `Comment: ${comment}\n` : ""}Email: ${customer.email}\nStripe: ${link}`,
    customer.email,
  );
}

const invoiceSubscriptionId = (inv: Stripe.Invoice) => {
  const s = inv.parent?.subscription_details?.subscription;
  return typeof s === "string" ? s : s?.id ?? null;
};

async function invoicePaymentFailed(inv: Stripe.Invoice) {
  const row = (await subRowsFor(invoiceSubscriptionId(inv)))[0] ?? null;
  const who = inv.customer_name || inv.customer_email || "A customer";
  await sendEmail(
    residential.notifyEmail,
    `Payment failed: ${who}`,
    `A ${money((inv.amount_due ?? 0) / 100)} payment failed. Stripe retries it and emails the customer automatically.${row ? "" : " (No matching sign-up found on the site.)"}\n\n${dashboard(`invoices/${inv.id}`)}`,
  );
}

// Disputes, refunds and fraud warnings only need a person to look, so they become an alert.
async function moneyAlert(subject: string, detail: string, path: string) {
  await sendEmail(residential.notifyEmail, subject, `${detail}\n\n${dashboard(path)}`);
}

async function handle(event: Stripe.Event) {
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      return checkoutPaid(event.data.object);
    case "checkout.session.async_payment_failed":
      return event.data.object.metadata?.res_kind === "client"
        ? moneyAlert("Client bank payment failed", "A client's bank payment for this month failed. Their autopay is set up, but this month's charge didn't go through; check the bank account with them.", `checkout/sessions/${event.data.object.id}`)
        : moneyAlert("Sign-up payment failed", "A bank payment from Checkout failed, so the sign-up is still unpaid.", `checkout/sessions/${event.data.object.id}`);
    case "setup_intent.succeeded":
      return setupSucceeded(event.data.object);
    case "customer.subscription.updated":
      await subscriptionChanged(event.data.object);
      return cancelScheduleChanged(event.data.object, event.data.previous_attributes);
    case "customer.subscription.deleted":
      return subscriptionChanged(event.data.object);
    case "invoice.paid": {
      const rows = await subRowsFor(invoiceSubscriptionId(event.data.object));
      const late = rows.filter((r) => r.status === "past_due").map((r) => r.id);
      if (late.length) must(await db().from("res_subscriptions").update({ status: "active" }).in("id", late));
      return;
    }
    case "invoice.payment_failed":
      return invoicePaymentFailed(event.data.object);
    case "charge.dispute.created":
      return moneyAlert("Dispute opened", `A customer disputed a ${money(event.data.object.amount / 100)} charge. Respond in Stripe before the deadline.`, `disputes/${event.data.object.id}`);
    case "charge.refunded":
      return moneyAlert("Refund issued", `${money(event.data.object.amount_refunded / 100)} was refunded.`, `payments/${event.data.object.payment_intent}`);
    case "radar.early_fraud_warning.created":
      return moneyAlert("Fraud warning", "Stripe flagged a charge as likely fraud. Consider refunding it before it becomes a dispute.", `radar/early_fraud_warnings/${event.data.object.id}`);
  }
}

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers.get("stripe-signature");
  if (!secret) return new Response("Webhook not configured: STRIPE_WEBHOOK_SECRET is missing", { status: 500 });
  if (!signature) return new Response("Missing Stripe-Signature header", { status: 400 });

  let event: Stripe.Event;
  try {
    event = await stripe().webhooks.constructEventAsync(await req.text(), signature, secret);
  } catch (e) {
    return new Response(`Webhook signature check failed: ${(e as Error).message}`, { status: 400 });
  }

  // Skip events already handled (Stripe can deliver the same event more than once).
  const seen = await db().from("res_stripe_events").select("id").eq("id", event.id).maybeSingle();
  if (seen.data) return Response.json({ received: true, duplicate: true });

  try {
    await handle(event);
  } catch (e) {
    console.error("[stripe:webhook]", event.type, event.id, e);
    // A 500 makes Stripe retry later.
    return new Response("Handler failed", { status: 500 });
  }
  await db().from("res_stripe_events").insert({ id: event.id, type: event.type });
  return Response.json({ received: true });
}
