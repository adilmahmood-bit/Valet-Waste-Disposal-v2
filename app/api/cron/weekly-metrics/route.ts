import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { residential } from "@/config/residential";
import { db, must } from "@/lib/residential/db";
import { sendEmail } from "@/lib/residential/email";
import { backfillEstimates, billableRows, computeMetrics, customerNames, mondayOf, toWeekRow, weekRows, weeklyEmail } from "@/lib/residential/metrics";
import { todaySD } from "@/lib/residential/schedule";

// Called every Monday morning (Supabase pg_cron + pg_net): saves this week's numbers to
// res_metrics_weekly and emails them to residential.metricsEmails. Needs
// "Authorization: Bearer <CRON_SECRET>". A week is only emailed once, so a retry is safe.
// ?dry=1      work it out and return the email, without saving or sending anything
// ?backfill=1 only fill this and earlier weeks that have no row with estimates from start
//             dates (never overwrites a row, sends nothing)
// ?resend=1   email this week again even if it already went out

export const dynamic = "force-dynamic";

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  const given = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!secret || !given) return false;
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(secret).digest();
  return timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const params = new URL(req.url).searchParams;
  const dryRun = params.get("dry") === "1";
  try {
    const rows = await billableRows();
    const today = todaySD();
    const week = mondayOf(today);
    if (params.get("backfill") === "1") {
      if (dryRun) return NextResponse.json({ error: "backfill has no dry run" }, { status: 400 });
      const added = await backfillEstimates(rows);
      return NextResponse.json({ backfilled: added });
    }

    const metrics = computeMetrics(rows, today);
    const history = await weekRows();
    const prev = history.filter((r) => r.week_start < week).at(-1) ?? null;
    const email = weeklyEmail(metrics, week, prev, await customerNames());
    if (dryRun) return NextResponse.json({ week, metrics, prev, email });

    const existing = history.find((r) => r.week_start === week);
    must(await db().from("res_metrics_weekly").upsert({ ...toWeekRow(metrics, week, "snapshot"), emailed_at: existing?.emailed_at ?? null }));

    let sent = 0;
    const failed: string[] = [];
    if (!existing?.emailed_at || params.get("resend") === "1") {
      for (const to of residential.metricsEmails) {
        // Someone who already got this week's email (another address failed) isn't sent it twice.
        const got = params.get("resend") === "1" ? [] : (must(await db().from("res_email_log").select("id").eq("to", to).eq("status", "sent").like("subject", `${email.subject.split(":")[0]}:%`).gte("at", week).limit(1)) as unknown[]);
        if (got.length) continue;
        const send = () => sendEmail(to, email.subject, email.text, residential.notifyEmail, undefined, email.html);
        const ok = (await send()) || (await new Promise((r) => setTimeout(r, 3000)).then(send));
        if (ok) sent += 1;
        else failed.push(to);
      }
      // Only marked as sent when everyone got it, so running this again reaches the rest.
      if (!failed.length) must(await db().from("res_metrics_weekly").update({ emailed_at: new Date().toISOString() }).eq("week_start", week));
    }
    if (failed.length) {
      console.error(`[cron:weekly-metrics] week=${week} email failed for ${failed.length} of ${residential.metricsEmails.length}`);
      return NextResponse.json({ week, metrics, sent, failed: failed.length }, { status: 502 });
    }
    console.log(`[cron:weekly-metrics] week=${week} customers=${metrics.customers} properties=${metrics.properties} sent=${sent}`);
    return NextResponse.json({ week, metrics, sent });
  } catch (e) {
    console.error("[cron:weekly-metrics] failed", e);
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
