import { createHash, timingSafeEqual } from "node:crypto";
import { after, NextResponse } from "next/server";
import { submitChangedPages } from "@/lib/indexnow";
import { dueAlerts, sendDueAlerts } from "@/lib/residential/holiday-alerts";

// Called every morning (Supabase pg_cron + pg_net). Emails people whose own pickup moves
// for a holiday in the next few days. Needs
// "Authorization: Bearer <CRON_SECRET>". Safe to retry: nobody is alerted twice for a holiday.
// It also tells Bing about changed pages (lib/indexnow.ts), as the site's once-a-day job.
// ?dry=1 lists who is due without sending anything.

export const dynamic = "force-dynamic";

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  const given = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!secret || !given) return false;
  const hash = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(hash(given), hash(secret));
}

export async function POST(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    if (new URL(req.url).searchParams.get("dry") === "1") {
      return NextResponse.json({ due: (await dueAlerts()).map((items) => items.map((d) => ({ city: d.row.city, day: d.row.trash_day, holiday: d.move.date, message: d.message }))) });
    }
    after(submitChangedPages);
    const sent = await sendDueAlerts();
    console.log(`[cron:holiday-alerts] emails=${sent.emails}`);
    return NextResponse.json(sent);
  } catch (e) {
    console.error("[cron:holiday-alerts] failed", e);
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
