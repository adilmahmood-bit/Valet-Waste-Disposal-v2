import { planById } from "@/config/residential";
import { SITE } from "@/lib/blog";
import { db, must } from "./db";
import { signCardToken } from "./pay-link";
import { createCheckout, ensureStripeCustomer, stripe } from "./stripe";

// After Adil marks a quote as accepted, the customer saves a card through this permanent link. It opens
// the same Stripe page as a normal sign-up, so nothing is charged and the property then waits in Approvals.

const base = () => (process.env.NODE_ENV === "production" ? SITE : "http://localhost:3000");
export const cardLinkUrl = (subscriptionRowId: string) => `${base()}/pay/card/${signCardToken(subscriptionRowId)}`;

type Row = {
  id: string;
  plan: string;
  price: number;
  status: string;
  stripe_checkout_session_id: string | null;
  address: { id: string; street: string; city: string; zip: string; status: string; customer: { id: string; name: string; email: string; mobile: string; stripe_customer_id: string | null } };
};

// Where the link goes: Stripe's card page, or null when there's no card left to save.
export async function cardPageUrl(subscriptionRowId: string) {
  const row = must(
    await db()
      .from("res_subscriptions")
      .select("id, plan, price, status, stripe_checkout_session_id, address:res_addresses(id, street, city, zip, status, customer:res_customers(id, name, email, mobile, stripe_customer_id))")
      .eq("id", subscriptionRowId)
      .maybeSingle(),
  ) as unknown as Row | null;
  const plan = planById(row?.plan ?? "");
  if (!row || !plan || row.status !== "pending_billing" || row.address.status !== "signed_up") return null;

  // A page they already opened is used again; one they finished means our webhook is just behind.
  if (row.stripe_checkout_session_id) {
    const open = await stripe().checkout.sessions.retrieve(row.stripe_checkout_session_id);
    if (open.status === "complete") return null;
    if (open.status === "open" && open.url) return open.url;
  }
  const { customer, ...a } = row.address;
  const stripeCustomerId = await ensureStripeCustomer({
    id: customer.id,
    name: customer.name,
    email: customer.email,
    mobile: customer.mobile,
    stripeCustomerId: customer.stripe_customer_id,
    address: { street: a.street, city: a.city, zip: a.zip },
  });
  if (stripeCustomerId !== customer.stripe_customer_id) must(await db().from("res_customers").update({ stripe_customer_id: stripeCustomerId }).eq("id", customer.id));
  const session = await createCheckout({
    stripeCustomerId,
    plan,
    total: Number(row.price),
    properties: [{ addressId: a.id, subscriptionRowId: row.id }],
    origin: base(),
    successQuery: new URLSearchParams({ status: "signed_up", name: customer.name.split(" ")[0] }),
  });
  must(await db().from("res_subscriptions").update({ stripe_customer_id: stripeCustomerId, stripe_checkout_session_id: session.id }).eq("id", row.id));
  return session.url;
}
