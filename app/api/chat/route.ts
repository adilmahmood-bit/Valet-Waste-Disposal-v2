import { after, NextResponse, type NextRequest } from "next/server";
import { residential, chatbotOn } from "@/config/residential";
import { chatReply, type ChatTurn, type SendResult, type TeamRequest } from "@/lib/residential/chatbot";
import { sendEmail } from "@/lib/residential/email";
import { hideCards } from "@/lib/residential/hide-cards";
import { hubspotConfigured, upsertContact, addTask } from "@/lib/residential/hubspot";
import { allow, HOUR } from "@/lib/residential/rate-limit";
import { clientIp, isEmail, str } from "@/lib/residential/request";
import { SOURCE_COOKIE, REFERRAL_COOKIE, cleanCode, normalizeSource } from "@/lib/residential/tracking";

// The website chat assistant (lib/residential/chatbot.ts). We don't store chats. When someone asks to be
// contacted, the chat is emailed to Adil and, if they gave an email, added to HubSpot.

const MAX_TURNS = 40;
const MAX_TEXT = 600;

// Limits so nobody can run up the bill or flood the inbox. Kept in memory, so they start over when the
// site restarts; the spending limit in the Claude Console is the hard stop.

function readTurns(raw: unknown): ChatTurn[] | null {
  if (!Array.isArray(raw) || !raw.length || raw.length > MAX_TURNS) return null;
  const turns: ChatTurn[] = [];
  for (const [i, m] of raw.entries()) {
    const role = i % 2 ? "assistant" : "user";
    const text = str(m?.text, role === "user" ? MAX_TEXT : 3000);
    if (m?.role !== role || !text) return null;
    // Card numbers never leave our server, even if someone types one.
    turns.push({ role, text: hideCards(text) });
  }
  return turns.length % 2 ? turns : null; // must end with the visitor
}

export async function POST(req: NextRequest) {
  if (!chatbotOn) return NextResponse.json({ error: "off" }, { status: 404 });
  const { phone, email } = residential.contact;
  const sorry = (error: string, status: number) => NextResponse.json({ error }, { status });

  // Only our own pages may use it.
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  const origin = req.headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) return sorry("bad request", 403);
  if (Number(req.headers.get("content-length") ?? 0) > 100_000) return sorry("bad request", 413);

  const turns = readTurns((await req.json().catch(() => null))?.messages);
  if (!turns) return sorry(`This chat is too long to continue. Please call or text ${phone}, or email ${email}.`, 400);

  const ip = clientIp(req) ?? "unknown";
  if (!allow(`ip:${ip}`, 40, HOUR) || !allow("all", 1500, 24 * HOUR)) {
    return sorry(`We've had a lot of messages. Please call or text ${phone}, or email ${email}.`, 429);
  }

  const sendToTeam = async (r: TeamRequest): Promise<SendResult> => {
    const name = str(r.name, 120).replace(/\s+/g, " ");
    const mail = str(r.email, 200).toLowerCase();
    const tel = str(r.phone, 40);
    const said = turns.filter((t) => t.role === "user").map((t) => t.text).join("\n");
    // Contact details must be ones the visitor typed, not ones the assistant made up.
    const mailOk = isEmail(mail) && said.toLowerCase().includes(mail);
    const digits = tel.replace(/\D/g, "").slice(-10);
    const telOk = digits.length === 10 && said.replace(/\D/g, "").includes(digits);
    if (!name || (!mailOk && !telOk)) return { ok: false, note: "Not sent. Ask for their name and a valid phone number or email." };
    if (!allow(`send:${ip}`, 3, 24 * HOUR) || !allow("send", 60, 24 * HOUR)) return { ok: false, note: `Not sent. Ask them to call or text ${phone}.` };

    const details = [
      `Name: ${name}`,
      `Phone: ${telOk ? tel : "-"}`,
      `Email: ${mailOk ? mail : "-"}`,
      `What they need: ${hideCards(str(r.request, 600))}`,
      "",
      "The chat:",
      ...turns.map((t) => `${t.role === "user" ? "Visitor" : "Assistant"}: ${t.text}`),
    ].join("\n");
    if (!(await sendEmail(residential.notifyEmail, `Website chat: ${name} wants to hear from you`, details, mailOk ? mail : undefined))) {
      return { ok: false, note: `Not sent, something went wrong. Ask them to call or text ${phone}.` };
    }
    const source = normalizeSource(req.cookies.get(SOURCE_COOKIE)?.value);
    const referralCode = cleanCode(req.cookies.get(REFERRAL_COOKIE)?.value);
    after(async () => {
      if (!mailOk || !hubspotConfigured()) return; // HubSpot contacts are matched by email
      const localRef = `chat:${crypto.randomUUID()}`;
      try {
        const id = await upsertContact({ email: mail, name, mobile: telOk ? tel : "", zip: null, source, referralCode }, localRef);
        await addTask(id, `Website chat: contact ${name}`, details, localRef);
      } catch (e) {
        console.error(`[hubspot] ${localRef}:`, e);
      }
    });
    return { ok: true, note: "Sent to the team." };
  };

  try {
    const reply = await chatReply(turns, sendToTeam);
    if (reply) return NextResponse.json({ reply });
  } catch (e) {
    console.error("[chat]", e);
  }
  return sorry(`Sorry, I can't answer right now. Please call or text ${phone}, or email ${email}.`, 502);
}
