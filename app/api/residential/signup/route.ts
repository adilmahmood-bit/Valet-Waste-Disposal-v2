import { after, NextResponse, type NextRequest } from "next/server";
import {
  residential,
  planById,
  planPrice,
  money,
  isServiceZip,
  quoteRequiredFlags,
  accessFlagLabel,
  propertyTypeLabel,
  sourceLabel,
} from "@/config/residential";
import { db, must, type CustomerRow } from "@/lib/residential/db";
import { encryptGateCode } from "@/lib/residential/crypto";
import { firstServiceDate, addDays, formatLong, fullDayName } from "@/lib/residential/schedule";
import { syncCustomer, addNote, addTask, submitForm } from "@/lib/residential/hubspot";
import { sendEmail } from "@/lib/residential/email";
import { ensureStripeCustomer, createCheckout, signupLineItems } from "@/lib/residential/stripe";
import { cleanCode, normalizeSource } from "@/lib/residential/tracking";
import { clientIp, formContext, isEmail, publicOrigin, splitName, str } from "@/lib/residential/request";
import { hashNewPassword, passwordProblem } from "@/lib/residential/portal-auth";

const bad =(error: string) => NextResponse.json({ error }, { status: 400 });

type Property = {
  street: string;
  city: string;
  zip: string;
  trashDay: string;
  bins: number;
  accessFlags: string[];
  gateCode: string;
  accessNotes: string;
};

function readProperty(p: Record<string, unknown>): Property {
  return {
    street: str(p.street),
    city: str(p.city, 80) || "San Diego",
    zip: str(p.zip, 10).replace(/\D/g, "").slice(0, 5),
    trashDay: str(p.trashDay, 3),
    bins: Number(p.bins),
    accessFlags: Array.isArray(p.accessFlags) ? residential.accessFlags.map((a) => a.id).filter((id) => (p.accessFlags as unknown[]).includes(id)) : [],
    gateCode: str(p.gateCode, 60),
    accessNotes: str(p.accessNotes, 1000),
  };
}

function propertyProblem(p: Property) {
  if (!p.street || p.zip.length !== 5) return "Please enter your street address and ZIP.";
  if (!isServiceZip(p.zip)) return `We don't serve ${p.zip} yet. Please join the waitlist.`;
  if (!(residential.serviceDays as string[]).includes(p.trashDay)) return "Please choose your trash day.";
  if (!Number.isInteger(p.bins) || p.bins < residential.bins.min || p.bins > residential.bins.max) return "Please choose your number of cans.";
  return null;
}

// One sign-up covers one to maxPropertiesPerSignup properties on the same plan. Properties with a
// steep driveway, stairs or a long walk become quote requests; the rest share one card checkout.
async function handle(req: NextRequest) {
  const b = await req.json().catch(() => ({}));

  const list = Array.isArray(b.properties) ? b.properties : [b];
  if (!list.length) return bad("Please add a property.");
  if (list.length > residential.maxPropertiesPerSignup) {
    return bad(`You can sign up ${residential.maxPropertiesPerSignup} properties at a time. For more, call or text us at ${residential.contact.phone}.`);
  }
  const properties: Property[] = list.map((p: unknown) => readProperty((p && typeof p === "object" ? p : {}) as Record<string, unknown>));
  const propertyType = str(b.propertyType, 40);
  const plan = planById(str(b.plan, 20));
  const name = str(b.name, 120);
  const mobile = str(b.mobile, 40);
  const email = str(b.email, 200).toLowerCase();
  const source = normalizeSource(str(b.source, 40));
  const referralCode = cleanCode(str(b.referralCode, 40));

  for (const p of properties) {
    const problem = propertyProblem(p);
    if (problem) return bad(properties.length > 1 && p.street ? `${p.street}: ${problem}` : problem);
  }
  const key = (p: Property) => `${p.street.toLowerCase().replace(/[^a-z0-9]/g, "")}|${p.zip}`;
  if (new Set(properties.map(key)).size < properties.length) return bad("The same address is listed twice. Please remove one.");
  if (!residential.propertyTypes.some((p) => p.id === propertyType)) return bad("Please choose a property type.");
  if (!plan || !plan.enabled) return bad("Please choose a plan.");
  if (!name || !mobile || !isEmail(email)) return bad("Please enter your name, mobile number and a valid email.");
  if (b.termsAccepted !== true) return bad("Please accept the Residential Service Terms.");
  if (b.termsVersion !== residential.terms.version) return bad("The terms have changed. Please reload the page and review them again.");

  const items = properties.map((p) => {
    const quoteFor = quoteRequiredFlags(p.accessFlags);
    const status = quoteFor.length ? ("quote_needed" as const) : ("signed_up" as const);
    return {
      ...p,
      status,
      reason: quoteFor.map((f) => f.label).join(", "),
      price: planPrice(plan, p.bins),
      startDate: status === "signed_up" ? firstServiceDate(p.trashDay, residential.startLeadDays) : null,
      full: `${p.street}, ${p.city} ${p.zip}`,
    };
  });
  const ready = items.filter((i) => i.status === "signed_up");
  const quotes = items.filter((i) => i.status === "quote_needed");
  const status = ready.length ? "signed_up" : "quote_needed";
  // The earliest first service among the properties starting now.
  const startDate = ready.map((i) => i.startDate!).sort()[0] ?? null;
  const payNow = residential.payments.enabled && ready.length > 0;
  // Looked up before anything is saved, so a missing Stripe price can't leave a sign-up we can't charge later.
  if (payNow) await signupLineItems(plan, ready.map((i) => i.bins));

  // One customer per email; a host adding a second property reuses it. First-touch source wins.
  const existing = must(await db().from("res_customers").select("*").eq("email", email).maybeSingle()) as CustomerRow | null;
  // A new account picks its password here. An existing email keeps its own: the sign-up form
  // can't prove who's typing, so it never sets or changes the password of an account that
  // already exists (they sign in by emailed link and create one there if they have none).
  let passwordHash: string | null = null;
  if (!existing) {
    const password = typeof b.password === "string" ? b.password : "";
    const problem = passwordProblem(password, typeof b.confirm === "string" ? b.confirm : "", email);
    if (problem) return bad(problem);
    passwordHash = await hashNewPassword(password);
  }
  let customerId: string;
  // What the form said, when it differs from an existing account (the account keeps its own).
  let contactMismatch = "";
  if (existing) {
    customerId = existing.id;
    // The form can't prove who's typing, so an existing account's name, mobile and property type
    // stay as they are (the name may carry the company, e.g. "Nate Gozlan (Pacific Estate)").
    // Only blanks are filled and first-touch source/referral kept; Adil is told about differences.
    must(
      await db()
        .from("res_customers")
        .update({
          name: existing.name || name,
          mobile: existing.mobile || mobile,
          property_type: existing.property_type || propertyType,
          source: existing.source ?? (source || null),
          referral_code: existing.referral_code ?? (referralCode || null),
        })
        .eq("id", customerId),
    );
    const diffs = [
      existing.name && existing.name !== name ? `name "${name}" (account: "${existing.name}")` : "",
      existing.mobile && existing.mobile !== mobile ? `mobile ${mobile} (account: ${existing.mobile})` : "",
    ].filter(Boolean);
    if (diffs.length) contactMismatch = `Existing account. The form gave a different ${diffs.join(" and ")}; the account was not changed.`;
  } else {
    const row = must(
      await db()
        .from("res_customers")
        .insert({
          name,
          mobile,
          email,
          property_type: propertyType,
          source: source || null,
          referral_code: referralCode || null,
          password_hash: passwordHash,
          password_set_at: new Date().toISOString(),
        })
        .select("id")
        .single(),
    ) as { id: string };
    customerId = row.id;
  }

  // Ids are made here so each address, subscription and quote can be saved in one insert per table.
  const rows = items.map((i) => ({ ...i, addressId: crypto.randomUUID(), subscriptionRowId: crypto.randomUUID() }));
  must(
    await db()
      .from("res_addresses")
      .insert(
        rows.map((i) => ({
          id: i.addressId,
          customer_id: customerId,
          street: i.street,
          city: i.city,
          zip: i.zip,
          trash_day: i.trashDay,
          bins: i.bins,
          access_flags: i.accessFlags,
          access_notes: i.accessNotes || null,
          gate_code_encrypted: i.gateCode ? encryptGateCode(i.gateCode) : null,
          status: i.status,
        })),
      ),
  );
  must(
    await db()
      .from("res_subscriptions")
      .insert(rows.map((i) => ({ id: i.subscriptionRowId, address_id: i.addressId, plan: plan.id, price: i.price, start_date: i.startDate }))),
  );
  const quoteRows = rows.filter((i) => i.status === "quote_needed");
  const readyRows = rows.filter((i) => i.status === "signed_up");
  if (quoteRows.length) {
    must(await db().from("res_quote_requests").insert(quoteRows.map((i) => ({ address_id: i.addressId, reason: i.reason, plan: plan.id }))));
  }

  // The e-sign record, one per property.
  const acceptedAt = new Date().toISOString();
  must(
    await db()
      .from("res_terms_acceptances")
      .insert(
        rows.map((i) => ({
          customer_id: customerId,
          address_id: i.addressId,
          terms_version: residential.terms.version,
          accepted_at: acceptedAt,
          ip: clientIp(req),
          user_agent: req.headers.get("user-agent")?.slice(0, 500) ?? null,
        })),
      ),
  );

  // The customer saves a card on Stripe's page next. Nothing is charged until Adil approves the
  // properties in the admin; the webhook emails both of them once the card is saved.
  let checkoutUrl: string | null = null;
  if (payNow) {
    const [first] = readyRows;
    const stripeCustomerId = await ensureStripeCustomer({
      id: customerId,
      name: existing?.name || name,
      email,
      mobile: existing?.mobile || mobile,
      stripeCustomerId: existing?.stripe_customer_id ?? null,
      address: { street: first.street, city: first.city, zip: first.zip },
    });
    if (stripeCustomerId !== existing?.stripe_customer_id) {
      must(await db().from("res_customers").update({ stripe_customer_id: stripeCustomerId }).eq("id", customerId));
    }
    const thanks = new URLSearchParams({ status, name: name.split(" ")[0] });
    if (startDate) thanks.set("start", startDate);
    if (rows.length > 1) thanks.set("n", String(readyRows.length));
    if (quoteRows.length) thanks.set("quotes", String(quoteRows.length));
    const session = await createCheckout({
      stripeCustomerId,
      plan,
      total: Math.round(readyRows.reduce((n, i) => n + i.price, 0) * 100) / 100,
      properties: readyRows,
      origin: publicOrigin(req),
      successQuery: thanks,
    });
    must(
      await db()
        .from("res_subscriptions")
        .update({ stripe_customer_id: stripeCustomerId, stripe_checkout_session_id: session.id })
        .in("id", readyRows.map((i) => i.subscriptionRowId)),
    );
    checkoutUrl = session.url;
  }

  const ip = clientIp(req);
  const many = rows.length > 1;
  const ctx = formContext(req, b.pageUri, ready.length ? "Residential sign-up" : "Residential quote request");
  const per = plan.billing === "monthly" ? "/month" : " one time";
  const total = money(Math.round(readyRows.reduce((n, i) => n + i.price, 0) * 100) / 100) + per;
  const summary = [
    `Name: ${name}`,
    `Mobile: ${mobile}`,
    `Email: ${email}`,
    `Plan: ${plan.name}`,
    `Property type: ${propertyTypeLabel(propertyType)}`,
    ...(many && ready.length ? [`Total: ${total} for ${ready.length} ${ready.length === 1 ? "property" : "properties"}`] : []),
    ...rows.flatMap((i, n) => [
      ...(many ? ["", `Property ${n + 1}${i.status === "quote_needed" ? ` (quote needed: ${i.reason})` : ""}`] : []),
      `Address: ${i.full}`,
      `Trash day: ${fullDayName(i.trashDay)}`,
      `Cans: ${i.bins}`,
      `Price: ${money(i.price)}${per}`,
      `Access: ${i.accessFlags.map(accessFlagLabel).join(", ") || "none"}`,
      `Notes: ${i.accessNotes || "-"}`,
    ]),
    "",
    `Source: ${sourceLabel(source) || "-"}${referralCode ? `, referral code ${referralCode}` : ""}`,
    ...(contactMismatch ? ["", contactMismatch] : []),
  ].join("\n");

  // Every sign-up gets a welcome call (Adnan, 2026-12-23).
  const callFor = `Call ${name} at ${mobile} to introduce yourself. Ask about special instructions, and confirm whether they're a homeowner or a property manager (they picked: ${propertyTypeLabel(propertyType) || "nothing"}).`;

  after(async () => {
    const contactId = await syncCustomer(customerId);
    if (contactId) {
      await addTask(contactId, `Welcome call: ${name}`, `${callFor}\n\n${summary}`, `address:${rows[0].addressId}`).catch(() => {});
      for (const i of rows) {
        await addNote(
          contactId,
          `Accepted Residential Service Terms ${residential.terms.version} at ${acceptedAt} for ${i.full}. IP ${ip ?? "unknown"}.`,
          `address:${i.addressId}`,
        ).catch(() => {});
        if (i.status === "quote_needed") {
          await addTask(contactId, `Residential quote: ${i.full}`, `Text a custom price. Reason: ${i.reason}.\n\n${summary}`, `address:${i.addressId}`).catch(() => {});
        }
      }
    }
    await submitForm(
      ready.length ? "signup" : "quote",
      { email, ...splitName(name), mobilephone: mobile, zip: rows[0].zip },
      ctx,
      `address:${rows[0].addressId}`,
    );

    const first = name.split(" ")[0];
    const bye = `Questions? Call or text ${residential.contact.phone}.\n\nDoorstep Disposal`;
    const serviceLines = readyRows
      .map((i) => `${i.full}\nCans out the evening of ${formatLong(addDays(i.startDate!, -1))}, back after pickup on ${formatLong(i.startDate!)}. ${i.bins} cans, ${money(i.price)}${per}.`)
      .join("\n\n");
    const quoteLines = quoteRows.map((i) => i.full).join("\n");
    // Card sign-ups get their email from the Stripe webhook once the card is saved.
    if (!payNow && ready.length) {
      await sendEmail(
        email,
        "You're signed up - Doorstep Disposal",
        `Hi ${first},\n\nYou're signed up for ${plan.name}. First service:\n\n${serviceLines}\n\n${readyRows.length > 1 ? `Total: ${total}.\n` : ""}${residential.payments.enabled ? "" : "We'll text you to set up billing before your first visit.\n"}\n${bye}`,
      );
    }
    if (quoteRows.length) {
      await sendEmail(
        email,
        "We got your request - Doorstep Disposal",
        `Hi ${first},\n\nThanks for your request for:\n${quoteLines}\n\nWe'll look at your access notes and text you a custom price. Service there starts once you approve it.\n\n${bye}`,
      );
    }
    const what = many ? `${rows.length} properties (${name})` : rows[0].full;
    await sendEmail(
      residential.notifyEmail,
      `${!ready.length ? "Quote needed" : payNow ? "New sign-up (no card yet)" : "New residential sign-up"}: ${what}`,
      `${startDate ? `${payNow ? "Earliest first" : "First"} service ${startDate}.` : ""}${quoteRows.length ? `${startDate ? "\n" : ""}Quote needed for ${quoteRows.map((i) => `${i.full} (${i.reason})`).join("; ")}.` : ""}${payNow ? "\nThey were sent to Stripe to save a card. Nothing is charged. You'll get a second email to approve them once the card is saved." : ""}\n\n${callFor}\n\n${summary}`,
      email,
    );
  });

  return NextResponse.json({ ok: true, status, startDate, checkoutUrl, properties: ready.length, quotes: quotes.length });
}

export async function POST(req: NextRequest) {
  try {
    return await handle(req);
  } catch (e) {
    console.error("[residential:signup]", e);
    return NextResponse.json(
      { error: `Something went wrong on our end. Please call or text ${residential.contact.phone}.` },
      { status: 500 },
    );
  }
}
