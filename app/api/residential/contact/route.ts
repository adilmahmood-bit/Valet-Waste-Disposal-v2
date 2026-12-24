import { after, NextResponse, type NextRequest } from "next/server";
import { residential } from "@/config/residential";
import { hubspotConfigured, upsertContact, addTask } from "@/lib/residential/hubspot";
import { sendEmail } from "@/lib/residential/email";
import { SOURCE_COOKIE, REFERRAL_COOKIE, cleanCode, normalizeSource } from "@/lib/residential/tracking";
import { isEmail, str } from "@/lib/residential/request";

// Contact us form (components/residential/ContactForm.tsx). Emails Adil the message, then writes a
// HubSpot contact and a follow-up task through the CRM API. (Not HubSpot's Forms API: it files our
// submissions as spam.)
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const email = str(body?.email, 200).toLowerCase();
  const phone = str(body?.phone, 40);
  const message = str(body?.message, 3000);
  const place = str(body?.place, 80);
  if (!isEmail(email) || !message) {
    return NextResponse.json({ error: "Please enter a valid email and tell us how we can help." }, { status: 400 });
  }

  const source = normalizeSource(req.cookies.get(SOURCE_COOKIE)?.value);
  const referralCode = cleanCode(req.cookies.get(REFERRAL_COOKIE)?.value);
  const localRef = `contact:${crypto.randomUUID()}`;
  const details = [
    `Email: ${email}`,
    `Phone: ${phone || "-"}`,
    `Area they checked: ${place || "-"}`,
    `Source: ${source || "-"}${referralCode ? `, referral code ${referralCode}` : ""}`,
    "",
    message,
  ].join("\n");

  after(async () => {
    await sendEmail(residential.notifyEmail, `Website message from ${email}`, details, email);
    if (!hubspotConfigured()) return;
    try {
      const contactId = await upsertContact(
        { email, name: "", mobile: phone, zip: /^\d{5}$/.test(place) ? place : null, source, referralCode },
        localRef,
      );
      await addTask(contactId, `Website message: reply to ${email}`, details, localRef);
    } catch (e) {
      console.error(`[hubspot] ${localRef}:`, e);
    }
  });

  return NextResponse.json({ ok: true });
}
