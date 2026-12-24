import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { alertFormDrafts, alertUnfinishedSignups } from "@/lib/residential/unfinished";

// Called every 15 minutes (Supabase pg_cron + pg_net, job "unfinished-forms"). Emails Adil about
// sign-ups with no card and forms nobody sent, an hour after the person stopped. Needs
// "Authorization: Bearer <CRON_SECRET>". Safe to retry: each is alerted once.
// ?dry=1 lists what is due without sending anything.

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
  const dryRun = new URL(req.url).searchParams.get("dry") === "1";
  // One failing doesn't stop the other.
  const [signups, forms] = await Promise.allSettled([alertUnfinishedSignups(dryRun), alertFormDrafts(dryRun)]);
  for (const r of [signups, forms]) if (r.status === "rejected") console.error("[cron:unfinished] failed", r.reason);
  const ok = signups.status === "fulfilled" && forms.status === "fulfilled";
  return NextResponse.json(
    { dryRun, signups: signups.status === "fulfilled" ? signups.value : "failed", forms: forms.status === "fulfilled" ? forms.value : "failed" },
    { status: ok ? 200 : 500 },
  );
}
