import type { SubscriptionRow } from "./db";

type Sub = Pick<SubscriptionRow, "status"> & { stripe_subscription_id?: string | null };

const ENDED = ["canceled", "incomplete_expired"];

// The Stripe subscription that is still billing this property, or null. The id stays on the row after a
// subscription ends, so the id alone doesn't mean the customer is on autopay.
export const liveStripeSub = (sub: Sub | null | undefined) => (sub?.stripe_subscription_id && !ENDED.includes(sub.status) ? sub.stripe_subscription_id : null);

export const stripeSubUrl = (id: string) => `https://dashboard.stripe.com/${process.env.STRIPE_SECRET_KEY?.includes("_test_") ? "test/" : ""}subscriptions/${id}`;
