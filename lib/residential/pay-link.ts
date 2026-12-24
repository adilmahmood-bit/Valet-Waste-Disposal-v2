import { createHmac, timingSafeEqual } from "node:crypto";

// A permanent link to a customer's autopay checkout. The token carries the customer and billing
// group, signed with the admin secret so nobody can swap in another customer's id. Nothing is
// stored: each click creates a fresh Stripe Checkout Session (those expire, the link doesn't).
const sign = (payload: string) => {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (!s) throw new Error("ADMIN_SESSION_SECRET is not set in .env.local");
  return createHmac("sha256", s).update(payload).digest("base64url");
};

export function payLinkUrl(base: string, customerId: string, group: string | null) {
  const payload = Buffer.from(JSON.stringify({ c: customerId, g: group })).toString("base64url");
  return `${base}/pay/${payload}.${sign(payload)}`;
}

// The link a customer with an accepted quote saves a card through (lib/residential/quote-card.ts).
export const signCardToken = (subscriptionRowId: string) => `${subscriptionRowId}.${sign(`card:${subscriptionRowId}`)}`;

export function readCardToken(token: string) {
  const [id, sig, extra] = token.split(".");
  if (!/^[0-9a-f-]{36}$/i.test(id) || !sig || extra !== undefined) return null;
  const x = Buffer.from(sig);
  const y = Buffer.from(sign(`card:${id}`));
  return x.length === y.length && timingSafeEqual(x, y) ? id : null;
}

export function readPayToken(token: string): { customerId: string; group: string | null } | null {
  const [payload, sig, extra] = token.split(".");
  if (!payload || !sig || extra !== undefined) return null;
  const x = Buffer.from(sig);
  const y = Buffer.from(sign(payload));
  if (x.length !== y.length || !timingSafeEqual(x, y)) return null;
  try {
    const d = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof d?.c !== "string" || !d.c) return null;
    if (d.g !== null && typeof d.g !== "string") return null;
    return { customerId: d.c, group: d.g };
  } catch {
    return null;
  }
}
