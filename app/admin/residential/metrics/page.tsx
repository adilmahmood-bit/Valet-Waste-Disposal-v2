import { residential } from "@/config/residential";
import { requireAdmin } from "@/lib/residential/admin-auth";
import { billableRows, computeMetrics, mondayOf, weekRows, type Metrics, type WeekRow } from "@/lib/residential/metrics";
import { todaySD } from "@/lib/residential/schedule";
import { Badge, btnGhost, card, SetupNotice } from "../ui";
import CustomersChart from "./CustomersChart";

export const dynamic = "force-dynamic";

const usd = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const short = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

function Delta({ now, before, fmt }: { now: number; before?: number; fmt: (n: number) => string }) {
  if (before === undefined) return null;
  const d = Math.round((now - before) * 100) / 100;
  if (d === 0) return <span className="text-slate-500">no change</span>;
  return <span className={d > 0 ? "text-emerald-700" : "text-red-700"}>{d > 0 ? `▲ ${fmt(d)}` : `▼ ${fmt(-d)}`}</span>;
}

// Customers, average price and properties per customer, week by week. The Monday job
// (/api/cron/weekly-metrics) saves each week and emails it to Adil and Adnan.
export default async function MetricsPage() {
  await requireAdmin();
  let now: Metrics;
  let weeks: WeekRow[];
  try {
    now = computeMetrics(await billableRows(), todaySD());
    weeks = await weekRows();
  } catch (e) {
    return <SetupNotice error={e} />;
  }
  const thisWeek = mondayOf(now.asOf);
  const base = weeks.filter((w) => w.week_start <= thisWeek).at(-1);
  const since = base ? `since Mon ${short(base.week_start)}` : "";
  const count = (n: number) => String(n);
  const dec = (n: number) => n.toFixed(2);

  const tiles: { label: string; value: string; sub?: string; delta?: React.ReactNode }[] = [
    { label: "Customers in service", value: String(now.customers), sub: `${now.propertyManagers} PM / STR, ${now.homeowners} ${now.homeowners === 1 ? "homeowner" : "homeowners"}`, delta: <Delta now={now.customers} before={base?.customers} fmt={count} /> },
    { label: "Properties serviced", value: String(now.properties), delta: <Delta now={now.properties} before={base?.properties} fmt={count} /> },
    { label: "Average price per property", value: usd(now.avgPrice), sub: "per month", delta: <Delta now={now.avgPrice} before={base?.avg_price} fmt={usd} /> },
    { label: "Average properties per customer", value: now.avgProperties.toFixed(2), delta: <Delta now={now.avgProperties} before={base?.avg_properties} fmt={dec} /> },
    { label: "Monthly recurring revenue", value: usd(now.mrr), delta: <Delta now={now.mrr} before={base?.mrr} fmt={usd} /> },
    { label: "Revenue per customer", value: usd(now.revenuePerCustomer), sub: "per month" },
  ];

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Metrics</h1>
          <p className="text-sm text-slate-600">
            Right now ({short(now.asOf)}){since && `, with change ${since}`}. Every Monday at 7 AM Pacific these numbers are saved for the week and emailed to {residential.metricsEmails.join(" and ")}.
          </p>
        </div>
        <a href="/admin/residential/metrics/email" target="_blank" rel="noopener" className={btnGhost}>
          Preview Monday email
        </a>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {tiles.map((t) => (
          <div key={t.label} className={`${card} p-4`}>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t.label}</p>
            <p className="mt-1 text-2xl font-bold">{t.value}</p>
            <p className="mt-1 text-xs text-slate-600 space-x-2">
              {t.delta}
              {t.sub && <span>{t.sub}</span>}
            </p>
          </div>
        ))}
      </div>

      <section className={`${card} p-4`}>
        <h2 className="font-semibold">Customers in service, by week</h2>
        <p className="text-xs text-slate-500 mb-3">Each bar is the count on that Monday. Hover a bar for properties and MRR.</p>
        <CustomersChart
          weeks={weeks.map((w) => ({ week: w.week_start, label: short(w.week_start), customers: w.customers, properties: w.properties, mrr: w.mrr, estimate: w.source === "estimate" }))}
        />
      </section>

      {now.upcoming.length > 0 && (
        <section className={`${card} p-4`}>
          <h2 className="font-semibold">Signed, starting later</h2>
          <p className="text-xs text-slate-500">Not counted above until their start date. {usd(now.upcomingMrr)}/month across {now.upcomingProperties} {now.upcomingProperties === 1 ? "property" : "properties"}.</p>
          <ul className="mt-2 divide-y divide-slate-100 text-sm">
            {now.upcoming.map((u) => (
              <li key={u.customerId} className="flex flex-col sm:flex-row sm:justify-between gap-x-3 py-2">
                <span>{u.name}</span>
                <span className="text-slate-600">
                  {u.properties} {u.properties === 1 ? "property" : "properties"} · {usd(u.mrr)}/month · starts {short(u.startDate)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={`${card} p-4 overflow-x-auto`}>
        <h2 className="font-semibold mb-2">Week by week</h2>
        {weeks.length === 0 ? (
          <p className="text-sm text-slate-500">No weeks recorded yet. The first snapshot is taken on Monday morning.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="py-2 pr-3">Week of</th>
                <th className="py-2 pr-3 text-right">Customers</th>
                <th className="py-2 pr-3 text-right">Properties</th>
                <th className="py-2 pr-3 text-right">Avg price / property</th>
                <th className="py-2 pr-3 text-right">Avg properties / customer</th>
                <th className="py-2 pr-3 text-right">MRR</th>
                <th className="py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[...weeks].reverse().map((w, i, all) => {
                const prev = all[i + 1];
                return (
                  <tr key={w.week_start}>
                    <td className="py-2 pr-3 whitespace-nowrap">{short(w.week_start)}</td>
                    <td className="py-2 pr-3 text-right">
                      {w.customers}{" "}
                      <span className="text-xs">
                        <Delta now={w.customers} before={prev?.customers} fmt={count} />
                      </span>
                    </td>
                    <td className="py-2 pr-3 text-right">{w.properties}</td>
                    <td className="py-2 pr-3 text-right">{usd(w.avg_price)}</td>
                    <td className="py-2 pr-3 text-right">{w.avg_properties.toFixed(2)}</td>
                    <td className="py-2 pr-3 text-right">{usd(w.mrr)}</td>
                    <td className="py-2 text-right whitespace-nowrap">
                      {w.source === "estimate" ? <Badge value="estimate" /> : w.emailed_at ? <span className="text-xs text-slate-500">emailed</span> : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      <p className="text-xs text-slate-500">
        How these are counted: a property counts once it&apos;s active with an active subscription and its start date has arrived; a customer counts when at least one of their properties does. Prices are monthly
        rates (quarterly clients at their monthly rate). Average price is MRR ÷ properties; average properties is properties ÷ customers. Weeks marked &quot;estimate&quot; came before weekly snapshots began
        and are rebuilt from start dates.
      </p>
    </div>
  );
}
