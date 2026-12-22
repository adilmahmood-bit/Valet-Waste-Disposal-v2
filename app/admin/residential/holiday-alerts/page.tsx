import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/residential/admin-auth";
import { db, must } from "@/lib/residential/db";
import { ALERTS_THROUGH, cityName, type AlertRow } from "@/lib/residential/holiday-alerts";
import { card, SetupNotice } from "../ui";

async function turnOff(form: FormData) {
  "use server";
  await requireAdmin();
  must(await db().from("res_holiday_alerts").update({ unsubscribed_at: new Date().toISOString() }).eq("id", String(form.get("id"))));
  revalidatePath("/admin/residential/holiday-alerts");
}

export default async function HolidayAlertsPage() {
  await requireAdmin();
  let rows: AlertRow[];
  try {
    rows = must(await db().from("res_holiday_alerts").select("*").order("consented_at", { ascending: false })) as AlertRow[];
  } catch (e) {
    return <SetupNotice error={e} />;
  }
  const on = rows.filter((r) => !r.unsubscribed_at);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Holiday alerts <span className="text-slate-500 font-medium">({new Set(on.map((r) => r.email)).size} {new Set(on.map((r) => r.email)).size === 1 ? "person" : "people"}, {on.length} {on.length === 1 ? "property" : "properties"})</span></h1>
        <p className="text-sm text-slate-500">
          People who asked to hear when a holiday moves trash day. Emails go out by themselves.
          Alerts are set through {ALERTS_THROUGH}.
        </p>
      </div>
      <section className={`${card} overflow-x-auto`}>
        <table className="w-full text-sm">
          <thead className="bg-slate-100 text-left">
            <tr>{["Signed up", "Email", "City", "Trash day", "Last alert", "Status"].map((h) => <th key={h} className="px-3 py-2 font-semibold">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={6} className="px-3 py-4 text-slate-500">Nobody yet.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-slate-200">
                <td className="px-3 py-2 whitespace-nowrap">{r.consented_at.slice(0, 10)}</td>
                <td className="px-3 py-2">{r.email}</td>
                <td className="px-3 py-2">{cityName(r.city)}</td>
                <td className="px-3 py-2">{r.trash_day}</td>
                <td className="px-3 py-2">{r.last_alert ?? "-"}</td>
                <td className="px-3 py-2">
                  {r.unsubscribed_at ? (
                    <span className="text-slate-500">Off since {r.unsubscribed_at.slice(0, 10)}</span>
                  ) : (
                    <form action={turnOff}>
                      <input type="hidden" name="id" value={r.id} />
                      <button className="font-semibold text-res-teal-dark underline underline-offset-2">Turn off</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
