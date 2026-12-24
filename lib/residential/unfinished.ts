import { planById, residential } from "@/config/residential";
import { SAVE_UNSENT_FORMS } from "@/lib/client/form-draft";
import { db, must } from "./db";
import { sendEmail } from "./email";
import { stripe } from "./stripe";

// Emails Adil about people who stopped partway: sign-ups with no card an hour after they were sent
// to Stripe, and forms started but not sent for an hour. Each is alerted once.
// Run every 15 minutes by /api/cron/unfinished.
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();
const when = (iso: string | number) =>
  new Date(iso).toLocaleString("en-US", { timeZone: "America/Los_Angeles", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

type Pending = {
  id: string;
  plan: string;
  created_at: string;
  stripe_checkout_session_id: string;
  address: { street: string; city: string; zip: string; status: string; customer: { id: string; name: string; email: string; mobile: string } };
};
const PENDING = "id, plan, created_at, stripe_checkout_session_id, address:res_addresses!inner(street, city, zip, status, customer:res_customers!inner(id, name, email, mobile))";
const claimKey = (session: string) => `unfinished_${session}`;

export async function alertUnfinishedSignups(dryRun = false) {
  const rows = must(
    await db().from("res_subscriptions").select(PENDING).eq("status", "pending_billing").not("stripe_checkout_session_id", "is", null).gte("created_at", ago(3 * DAY)),
  ) as unknown as Pending[];
  const groups = new Map<string, Pending[]>();
  for (const r of rows.filter((x) => x.address.status === "signed_up")) {
    groups.set(r.stripe_checkout_session_id, [...(groups.get(r.stripe_checkout_session_id) ?? []), r]);
  }
  if (!groups.size) return [];
  const claimed = new Set((must(await db().from("res_app_state").select("key").in("key", [...groups.keys()].map(claimKey))) as { key: string }[]).map((x) => x.key));

  const alerted: string[] = [];
  for (const [sessionId, items] of groups) {
    const key = claimKey(sessionId);
    if (claimed.has(key)) continue;
    try {
      const { customer } = items[0].address;
      // They tried again later: that newer sign-up is the one that counts.
      const later = must(
        await db()
          .from("res_subscriptions")
          .select("id, address:res_addresses!inner(customer_id)")
          .eq("address.customer_id", customer.id)
          .not("stripe_checkout_session_id", "is", null)
          .neq("stripe_checkout_session_id", sessionId)
          .gt("created_at", items[0].created_at)
          .limit(1),
      ) as unknown[];
      if (later.length) continue;
      const session = await stripe().checkout.sessions.retrieve(sessionId);
      // "complete" means the card is saved and our webhook is just behind.
      if (session.status === "complete" || Date.now() - session.created * 1000 < HOUR) continue;
      if (dryRun) {
        alerted.push(sessionId);
        continue;
      }
      // First one to add the key sends the email.
      const claim = await db().from("res_app_state").insert({ key, value: {}, updated_at: new Date().toISOString() });
      if (claim.error) {
        if (claim.error.code === "23505") continue;
        throw new Error(claim.error.message);
      }
      const list = items.map(({ address: a }) => `${a.street}, ${a.city} ${a.zip}`);
      const body = (link: string) =>
        [
          `${customer.name} signed up ${when(session.created * 1000)} but hasn't saved a card, so service isn't scheduled. A quick call or text may help them finish.`,
          "",
          `Mobile: ${customer.mobile}`,
          `Email: ${customer.email}`,
          `Plan: ${planById(items[0].plan)?.name ?? items[0].plan}`,
          `${list.length > 1 ? "Properties" : "Property"}: ${list.join("; ")}`,
          ...(link ? ["", `They can save their card here${session.expires_at ? ` until ${when(session.expires_at * 1000)}` : ""}. Only share it with them:`, link] : []),
          "",
          "Customers: https://yourdoorstepdisposal.com/admin/residential/customers",
        ].join("\n");
      const sent = await sendEmail(
        residential.notifyEmail,
        `Sign-up not finished: ${customer.name}`,
        body(session.url ?? ""),
        customer.email,
        body(session.url ? "(link removed)" : ""),
      );
      if (sent) alerted.push(sessionId);
      else await db().from("res_app_state").delete().eq("key", key); // try again next time
    } catch (e) {
      console.error(`[unfinished] sign-up ${sessionId}`, e);
    }
  }
  return alerted;
}

type Draft = { id: string; form: string; name: string | null; email: string | null; phone: string | null; address: string | null; created_at: string; updated_at: string };
const FORM: Record<string, string> = { contact: "Contact us", trial: "Free trial", signup: "Sign-up", waitlist: "Waitlist", quote: "Apartment quote" };

export async function alertFormDrafts(dryRun = false) {
  const due = !SAVE_UNSENT_FORMS ? [] : must(
    await db().from("res_form_drafts").select("*").is("alerted_at", null).lt("updated_at", ago(HOUR)).order("updated_at").limit(10),
  ) as Draft[];
  if (dryRun) return due.map((d) => d.id);

  const alerted: string[] = [];
  for (const d of due) {
    try {
      // One alert per person a day, however many forms they start.
      const col = d.email ? "email" : "phone";
      const recent = must(await db().from("res_form_drafts").select("id").eq(col, d[col]!).gte("alerted_at", ago(DAY)).limit(1)) as unknown[];
      const mine = must(await db().from("res_form_drafts").update({ alerted_at: new Date().toISOString() }).eq("id", d.id).is("alerted_at", null).select("id")) as unknown[];
      if (!mine.length || recent.length) continue;
      const sent = await sendEmail(
        residential.notifyEmail,
        `Form not finished: ${FORM[d.form] ?? d.form} (${when(d.updated_at)})`,
        [
          `Someone started the ${FORM[d.form] ?? d.form} form ${when(d.created_at)} and didn't send it.`,
          "",
          `Name: ${d.name ?? "-"}`,
          `Phone: ${d.phone ?? "-"}`,
          `Email: ${d.email ?? "-"}`,
          `Address: ${d.address ?? "-"}`,
          "",
          "They didn't send the form or agree to texts, so a short personal call or email is best.",
        ].join("\n"),
        d.email ?? undefined,
        "(contact details removed; see res_form_drafts, kept 30 days)",
      );
      if (sent) alerted.push(d.id);
      else await db().from("res_form_drafts").update({ alerted_at: null }).eq("id", d.id);
    } catch (e) {
      console.error(`[unfinished] draft ${d.id}`, e);
    }
  }
  // The privacy notices promise 30 days.
  must(await db().from("res_form_drafts").delete().lt("updated_at", ago(30 * DAY)).select("id"));
  return alerted;
}
