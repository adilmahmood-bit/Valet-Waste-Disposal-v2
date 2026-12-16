import { isAdmin } from "@/lib/residential/admin-auth";
import { billableRows, computeMetrics, customerNames, mondayOf, weekRows, weeklyEmail } from "@/lib/residential/metrics";
import { todaySD } from "@/lib/residential/schedule";

// Admin only: what the Monday email would say if it went out now. Nothing is saved or sent.
export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return new Response("Not signed in.", { status: 401 });
  const today = todaySD();
  const week = mondayOf(today);
  const prev = (await weekRows()).filter((r) => r.week_start < week).at(-1) ?? null;
  const { subject, html } = weeklyEmail(computeMetrics(await billableRows(), today), week, prev, await customerNames());
  const banner = `<div style="font-family:Arial,sans-serif;font-size:13px;background:#fff7ed;border-bottom:1px solid #fed7aa;padding:10px 24px;color:#7c2d12">Preview only, nothing was sent. Subject: <strong>${subject.replace(/</g, "&lt;")}</strong></div>`;
  // A replacer function, so the "$" in amounts isn't read as a replacement pattern.
  return new Response(html.replace(/<body[^>]*>/, (tag) => tag + banner), { headers: { "content-type": "text/html; charset=utf-8" } });
}
