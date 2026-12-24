import { db, must } from "./db";
import { addDays, todaySD, weekdayIndex } from "./schedule";

// Weekly business numbers for Admin > Metrics and the Monday email.
//
// A property counts once its address is active, its subscription is active (or late on a payment, since
// we still service it) with a monthly rate, and its start date has arrived. A customer counts when at least one of their
// properties does. Signed properties whose start date is still ahead are "starting soon".
// Prices are monthly rates (quarterly clients included, at their monthly rate).

export type MetricsRow = {
  addressId: string;
  street: string;
  customerId: string;
  customerName: string;
  propertyType: string;
  price: number;
  startDate: string | null;
};

export type Metrics = {
  asOf: string;
  customers: number;
  properties: number;
  mrr: number;
  avgPrice: number; // average monthly price per property
  avgProperties: number; // properties per customer
  revenuePerCustomer: number; // MRR per customer
  homeowners: number;
  propertyManagers: number;
  customerIds: string[];
  upcoming: { customerId: string; name: string; properties: number; mrr: number; startDate: string }[];
  upcomingCustomers: number; // customers with nothing in service yet
  upcomingProperties: number;
  upcomingMrr: number;
};

export type WeekRow = {
  week_start: string;
  customers: number;
  properties: number;
  mrr: number;
  avg_price: number;
  avg_properties: number;
  homeowners: number;
  property_managers: number;
  upcoming_customers: number;
  upcoming_properties: number;
  upcoming_mrr: number;
  customer_ids: string[];
  source: "snapshot" | "estimate";
  emailed_at: string | null;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

// The Monday on or before a date (weeks for these numbers run Monday to Sunday).
export const mondayOf = (d: string) => addDays(d, -((weekdayIndex(d) + 6) % 7));

// Every billable property that's live or signed to start, with its customer.
export async function billableRows(): Promise<MetricsRow[]> {
  type Raw = {
    id: string;
    street: string;
    status: string;
    customer: { id: string; name: string; property_type: string } | null;
    sub: { price: number; status: string; start_date: string | null }[] | null;
  };
  const rows = must(
    await db()
      .from("res_addresses")
      .select("id, street, status, customer:res_customers(id, name, property_type), sub:res_subscriptions(price, status, start_date)")
      .eq("status", "active"),
  ) as unknown as Raw[];
  return rows.flatMap((r) => {
    const s = r.sub?.[0];
    if (!r.customer || !s || !["active", "past_due"].includes(s.status) || !(Number(s.price) > 0)) return [];
    return [{ addressId: r.id, street: r.street, customerId: r.customer.id, customerName: r.customer.name, propertyType: r.customer.property_type, price: Number(s.price), startDate: s.start_date }];
  });
}

export function computeMetrics(rows: MetricsRow[], asOf: string): Metrics {
  const live = rows.filter((r) => !r.startDate || r.startDate <= asOf);
  const later = rows.filter((r) => r.startDate && r.startDate > asOf);

  const byCustomer = new Map<string, MetricsRow[]>();
  for (const r of live) byCustomer.set(r.customerId, [...(byCustomer.get(r.customerId) ?? []), r]);
  const customers = byCustomer.size;
  const properties = live.length;
  const mrr = round2(live.reduce((n, r) => n + r.price, 0));
  const types = [...byCustomer.values()].map((rs) => rs[0].propertyType);

  const soon = new Map<string, Metrics["upcoming"][number]>();
  for (const r of later) {
    const u = soon.get(r.customerId) ?? { customerId: r.customerId, name: r.customerName, properties: 0, mrr: 0, startDate: r.startDate! };
    u.properties += 1;
    u.mrr = round2(u.mrr + r.price);
    if (r.startDate! < u.startDate) u.startDate = r.startDate!;
    soon.set(r.customerId, u);
  }
  const upcoming = [...soon.values()].sort((a, b) => a.startDate.localeCompare(b.startDate));

  return {
    asOf,
    customers,
    properties,
    mrr,
    avgPrice: properties ? round2(mrr / properties) : 0,
    avgProperties: customers ? round2(properties / customers) : 0,
    revenuePerCustomer: customers ? round2(mrr / customers) : 0,
    homeowners: types.filter((t) => t === "homeowner").length,
    propertyManagers: types.filter((t) => t !== "homeowner").length,
    customerIds: [...byCustomer.keys()].sort(),
    upcoming,
    upcomingCustomers: upcoming.filter((u) => !byCustomer.has(u.customerId)).length,
    upcomingProperties: later.length,
    upcomingMrr: round2(later.reduce((n, r) => n + r.price, 0)),
  };
}

export function toWeekRow(m: Metrics, weekStart: string, source: WeekRow["source"]): Omit<WeekRow, "emailed_at"> {
  return {
    week_start: weekStart,
    customers: m.customers,
    properties: m.properties,
    mrr: m.mrr,
    avg_price: m.avgPrice,
    avg_properties: m.avgProperties,
    homeowners: m.homeowners,
    property_managers: m.propertyManagers,
    upcoming_customers: m.upcomingCustomers,
    upcoming_properties: m.upcomingProperties,
    upcoming_mrr: m.upcomingMrr,
    customer_ids: m.customerIds,
    source,
  };
}

export async function weekRows(): Promise<WeekRow[]> {
  const rows = must(await db().from("res_metrics_weekly").select("*").order("week_start")) as WeekRow[];
  return rows.map((r) => ({ ...r, mrr: Number(r.mrr), avg_price: Number(r.avg_price), avg_properties: Number(r.avg_properties), upcoming_mrr: Number(r.upcoming_mrr) }));
}

// Fills the weeks before snapshots began with estimates from today's properties and their
// start dates, from the first Monday with a customer up to this week's Monday (the Monday job
// replaces that week's estimate with a snapshot). Never overwrites a row.
export async function backfillEstimates(rows: MetricsRow[], now = new Date()) {
  const existing = new Set((await weekRows()).map((r) => r.week_start));
  const starts = rows.map((r) => r.startDate).filter((d): d is string => !!d).sort();
  if (!starts.length) return [];
  const thisWeek = mondayOf(todaySD(now));
  const added: Omit<WeekRow, "emailed_at">[] = [];
  for (let w = mondayOf(starts[0]); w <= thisWeek; w = addDays(w, 7)) {
    if (existing.has(w)) continue;
    const m = computeMetrics(rows, w);
    if (!m.customers && !added.length) continue; // skip empty weeks before the first customer
    added.push(toWeekRow(m, w, "estimate"));
  }
  if (added.length) must(await db().from("res_metrics_weekly").insert(added));
  return added;
}

// ---- the Monday email ----

const usd = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const shortDate = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const signed = (n: number, fmt: (x: number) => string) => (n > 0 ? `+${fmt(n)}` : n < 0 ? `−${fmt(-n)}` : "no change");

export const DASHBOARD_URL = "https://yourdoorstepdisposal.com/admin/residential/metrics";

export function weeklyEmail(m: Metrics, weekStart: string, prev: WeekRow | null, names: Map<string, string>) {
  const delta = (now: number, before: number | undefined, fmt: (x: number) => string) =>
    before === undefined ? "" : ` (${signed(round2(now - before), fmt)} vs ${shortDate(prev!.week_start)})`;
  const count = (x: number) => String(x);
  const dec = (x: number) => x.toFixed(2);

  const added = prev ? m.customerIds.filter((id) => !prev.customer_ids.includes(id)) : [];
  const lost = prev ? prev.customer_ids.filter((id) => !m.customerIds.includes(id)) : [];
  const nameOf = (id: string) => names.get(id) ?? "a customer no longer on file";

  const lines: [string, string][] = [
    ["Customers in service", `${m.customers}${delta(m.customers, prev?.customers, count)}`],
    ["Properties serviced", `${m.properties}${delta(m.properties, prev?.properties, count)}`],
    ["Average price per property", `${usd(m.avgPrice)}/month${delta(m.avgPrice, prev?.avg_price, usd)}`],
    ["Average properties per customer", `${m.avgProperties.toFixed(2)}${delta(m.avgProperties, prev?.avg_properties, dec)}`],
    ["Monthly recurring revenue", `${usd(m.mrr)}${delta(m.mrr, prev?.mrr, usd)}`],
    ["Revenue per customer", `${usd(m.revenuePerCustomer)}/month`],
    ["Customer mix", `${m.propertyManagers} ${m.propertyManagers === 1 ? "property manager / STR host" : "property managers / STR hosts"}, ${m.homeowners} ${m.homeowners === 1 ? "homeowner" : "homeowners"}`],
  ];
  const notes: string[] = [];
  if (added.length) notes.push(`New since last week: ${added.map(nameOf).join(", ")}.`);
  if (lost.length) notes.push(`No longer in service: ${lost.map(nameOf).join(", ")}.`);
  if (m.upcoming.length) {
    notes.push(
      `Signed, starting later: ${m.upcoming.map((u) => `${u.name}: ${u.properties} ${u.properties === 1 ? "property" : "properties"}, ${usd(u.mrr)}/month, starts ${shortDate(u.startDate)}`).join("; ")}.`,
    );
  }
  if (prev?.source === "estimate") notes.push(`Last week's numbers are an estimate from start dates; weekly snapshots began ${shortDate(weekStart)}.`);

  const subject = `Weekly numbers, week of ${shortDate(weekStart)}: ${m.customers} customers, ${m.properties} properties, ${usd(m.mrr)} MRR`;
  const text = [
    `Doorstep Disposal, week of ${shortDate(weekStart)}`,
    "",
    ...lines.map(([k, v]) => `${k}: ${v}`),
    ...(notes.length ? ["", ...notes] : []),
    "",
    `Dashboard: ${DASHBOARD_URL}`,
  ].join("\n");

  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#16324C">
<table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;border-collapse:separate">
<tr><td style="padding:20px 24px 8px"><div style="font-size:13px;font-weight:bold;color:#137F8C">Doorstep Disposal · weekly numbers</div>
<div style="font-size:20px;font-weight:bold;margin-top:4px">Week of ${esc(shortDate(weekStart))}</div></td></tr>
<tr><td style="padding:8px 24px"><table role="presentation" width="100%" style="border-collapse:collapse;font-size:14px">
${lines.map(([k, v]) => `<tr><td style="padding:8px 0;border-bottom:1px solid #e2e8f0;color:#475569">${esc(k)}</td><td style="padding:8px 0;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:bold">${esc(v)}</td></tr>`).join("\n")}
</table></td></tr>
${notes.length ? `<tr><td style="padding:8px 24px;font-size:13px;line-height:1.5;color:#334155">${notes.map((n) => `<p style="margin:8px 0">${esc(n)}</p>`).join("")}</td></tr>` : ""}
<tr><td style="padding:12px 24px 22px"><a href="${DASHBOARD_URL}" style="display:inline-block;background:#137F8C;color:#ffffff;text-decoration:none;font-weight:bold;font-size:14px;padding:10px 18px;border-radius:999px">Open the dashboard</a></td></tr>
</table></body></html>`;

  return { subject, text, html };
}

// Names for every customer a week's email may mention (including ones no longer active).
export async function customerNames(): Promise<Map<string, string>> {
  const rows = must(await db().from("res_customers").select("id, name")) as { id: string; name: string }[];
  return new Map(rows.map((r) => [r.id, r.name]));
}
