import { after, NextResponse, type NextRequest } from "next/server";
import { residential, isServiceZip } from "@/config/residential";
import { hubspotConfigured, upsertContact, addTask } from "@/lib/residential/hubspot";
import { sendEmail } from "@/lib/residential/email";
import { SOURCE_COOKIE, REFERRAL_COOKIE, cleanCode, normalizeSource } from "@/lib/residential/tracking";
import { tooMany } from "@/lib/residential/rate-limit";
import { isEmail, str } from "@/lib/residential/request";

// Contact us form (components/residential/ContactForm.tsx) and free trial requests (FreeTrialForm.tsx, topic "trial"). Emails Adil the message, then writes a
// HubSpot contact and a follow-up task through the CRM API. (Not HubSpot's Forms API: it files our
// submissions as spam.)
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const email = str(body?.email, 200).toLowerCase();
  const phone = str(body?.phone, 40);
  const trial = body?.topic === "trial";
  const address = str(body?.address, 200);
  const message = trial ? (address && `Free trial request (${residential.freeTrial})\nProperty address: ${address}`) : str(body?.message, 3000);
  const place = trial ? (address.match(/\b\d{5}(?=(-\d{4})?\s*$)/)?.[0] ?? "") : str(body?.place, 80);
  if (trial && !phone) {
    return NextResponse.json({ error: "Please enter your phone number so we can call you." }, { status: 400 });
  }
  if (!isEmail(email) || !message) {
    return NextResponse.json({ error: trial ? "Please enter a valid email and the property address." : "Please enter a valid email and tell us how we can help." }, { status: 400 });
  }

  const limited = tooMany(req, "contact", email);
  if (limited) return limited;

  const source = normalizeSource(req.cookies.get(SOURCE_COOKIE)?.value);
  const referralCode = cleanCode(req.cookies.get(REFERRAL_COOKIE)?.value);
  const localRef = `contact:${crypto.randomUUID()}`;
  const details = [
    `Email: ${email}`,
    `Phone: ${phone || "-"}`,
    trial ? `In our service area: ${place ? (isServiceZip(place) ? "yes" : "no") : "check, no ZIP code given"}` : `Area they checked: ${place || "-"}`,
    `Source: ${source || "-"}${referralCode ? `, referral code ${referralCode}` : ""}`,
    "",
    message,
  ].join("\n");

  after(async () => {
    await sendEmail(residential.notifyEmail, trial ? `Free trial request from ${email}` : `Website message from ${email}`, details, email);
    if (!hubspotConfigured()) return;
    try {
      const contactId = await upsertContact(
        { email, name: "", mobile: phone, zip: /^\d{5}$/.test(place) ? place : null, source, referralCode },
        localRef,
      );
      await addTask(contactId, trial ? `Free trial: call ${phone}` : `Website message: reply to ${email}`, details, localRef);
    } catch (e) {
      console.error(`[hubspot] ${localRef}:`, e);
    }
  });

  return NextResponse.json({ ok: true });
}
