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
    if (!existing?.emailed_at || params.get("resend") === "1") {
      for (const to of residential.metricsEmails) {
        await sendEmail(to, email.subject, email.text, residential.notifyEmail, undefined, email.html);
        sent += 1;
      }
      must(await db().from("res_metrics_weekly").update({ emailed_at: new Date().toISOString() }).eq("week_start", week));
    }
    console.log(`[cron:weekly-metrics] week=${week} customers=${metrics.customers} properties=${metrics.properties} sent=${sent}`);
    return NextResponse.json({ week, metrics, sent });
  } catch (e) {
    console.error("[cron:weekly-metrics] failed", e);
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
