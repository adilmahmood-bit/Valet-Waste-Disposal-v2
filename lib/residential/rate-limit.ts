import { NextResponse, type NextRequest } from "next/server";
import { residential } from "@/config/residential";
import { clientIp } from "./request";

// Limits for the public forms and the chat, so nobody can flood the inbox or use our email to spam
// others. Kept in memory, so they start over when the site restarts.
export const HOUR = 3_600_000;
const hits = new Map<string, { n: number; until: number }>();

export function allow(key: string, max: number, ms: number) {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, h] of hits) if (h.until < now) hits.delete(k);
  const h = hits.get(key);
  if (!h || h.until < now) {
    hits.set(key, { n: 1, until: now + ms });
    return true;
  }
  return ++h.n <= max;
}

// The answer to send when this form has been used too often, or null. Counted per visitor and per email
// typed, plus one total in case the visitor's address is faked. Call it once the form checks out, so
// fixing a typo doesn't use up tries.
export function tooMany(req: NextRequest, form: string, email: string) {
  const ip = clientIp(req);
  const ok = (!ip || allow(`${form}:ip:${ip}`, 10, HOUR)) && allow(`${form}:email:${email}`, 6, HOUR) && allow(`${form}:all`, 200, HOUR);
  return ok ? null : NextResponse.json({ error: `That's a lot of tries in a row. Please wait an hour, or call or text ${residential.contact.phone}.` }, { status: 429 });
}
