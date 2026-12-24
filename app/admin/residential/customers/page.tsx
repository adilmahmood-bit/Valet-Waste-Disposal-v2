import Link from "next/link";
import { after } from "next/server";
import { requireAdmin } from "@/lib/residential/admin-auth";
import { loadCustomers, type CustomerFilters, type CustomerLine } from "@/lib/residential/admin-data";
import { db } from "@/lib/residential/db";
import { todaySD } from "@/lib/residential/schedule";
import { hubspotConfigured, hubspotRecordUrl, pullContacts } from "@/lib/residential/hubspot";
import { residential, planById, sourceLabel, propertyTypeLabel, accessFlagLabel } from "@/config/residential";
import { liveStripeSub, stripeSubUrl } from "@/lib/residential/stripe-sub";
import { signupBilled } from "@/lib/residential/client-billing";
import { setAddressStatus, setServiceTerms, addPause, deletePause } from "../actions";
import { Badge, btn, btnGhost, card, field, SetupNotice } from "../ui";

const STATUSES = ["quote_needed", "signed_up", "active", "paused", "cancelled"];
const PULL_EVERY_MS = 15 * 60 * 1000;

// HubSpot is the master for contact details: refresh our copy in the background when stale.
async function pullIfStale() {
  if (!hubspotConfigured()) return;
  const { data } = await db().from("res_app_state").select("value").eq("key", "hubspot_last_pull").maybeSingle();
  const last = data?.value?.at ? Date.parse(data.value.at) : 0;
  if (Date.now() - last > PULL_EVERY_MS) after(() => pullContacts().catch((e) => console.error("[hubspot] pull", e)));
}

export default async function CustomersPage({ searchParams }: { searchParams: Promise<CustomerFilters> }) {
  await requireAdmin();
  const f = await searchParams;
  let rows: CustomerLine[];
  try {
    rows = await loadCustomers(f);
    await pullIfStale();
  } catch (e) {
    return <SetupNotice error={e} />;
  }
  // One card per customer with all their properties, like the Billing tab.
  const customers = groupByCustomer(rows);
  const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">
            Customers{" "}
            <span className="text-slate-500 font-medium">
              ({customers.length} · {rows.length} {rows.length === 1 ? "property" : "properties"})
            </span>
          </h1>
          <p className="text-sm text-slate-500">Everyone signed up and their properties: plan, status, trash day and HubSpot links. &quot;View as customer&quot; shows their portal.</p>
        </div>
        <a href={`/admin/residential/export?type=customers&${qs}`} className={btnGhost}>CSV</a>
      </div>

      <form className={`${card} p-4 flex flex-wrap gap-2 items-end`}>
        <input name="q" defaultValue={f.q} placeholder="Name, email, phone, street" className={`${field} flex-1 min-w-48`} aria-label="Search" />
        <select name="zip" defaultValue={f.zip ?? ""} className={field} aria-label="ZIP">
          <option value="">All ZIPs</option>
          {residential.serviceZips.map((z) => <option key={z}>{z}</option>)}
        </select>
        <select name="status" defaultValue={f.status ?? ""} className={field} aria-label="Status">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
        </select>
        <select name="source" defaultValue={f.source ?? ""} className={field} aria-label="Source">
          <option value="">All sources</option>
          {residential.sources.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
        <input name="ref" defaultValue={f.ref} placeholder="Promo code" className={`${field} w-36`} aria-label="Promo code" />
        <button className={btn}>Filter</button>
        <a href="?" className={btnGhost}>Clear</a>
      </form>

      <p className="text-xs text-slate-500">Edit names, phones and emails in HubSpot. They sync back here every 15 minutes, or from the Sync tab.</p>

      <ul className="space-y-3">
        {customers.map((g) => <CustomerCard key={g.customer.id} g={g} />)}
        {rows.length === 0 && <li className={`${card} p-4 text-slate-500`}>No customers match.</li>}
      </ul>
    </div>
  );
}

type CustomerGroup = { customer: CustomerLine["customer"]; rows: CustomerLine[] };

function groupByCustomer(rows: CustomerLine[]): CustomerGroup[] {
  const map = new Map<string, CustomerGroup>();
  for (const r of rows) {
    const g = map.get(r.customer.id) ?? { customer: r.customer, rows: [] };
    g.rows.push(r);
    map.set(r.customer.id, g);
  }
  // Within a customer: active first, then by street.
  const rank = (st: string) => (st === "active" ? 0 : st === "signed_up" ? 1 : st === "paused" ? 2 : st === "quote_needed" ? 3 : 4);
  for (const g of map.values()) g.rows.sort((a, b) => rank(a.status) - rank(b.status) || a.street.localeCompare(b.street));
  return [...map.values()];
}

const money = (n: number) => `$${n.toFixed(2)}`;

function CustomerCard({ g }: { g: CustomerGroup }) {
  const c = g.customer;
  const active = g.rows.filter((r) => r.status === "active");
  const monthly = active.reduce((n, r) => n + Number(r.sub?.price ?? 0), 0);
  // Billing groups, as on the Billing tab; one unnamed group shows no sub-heading.
  const groups = new Map<string, CustomerLine[]>();
  for (const r of g.rows) {
    const k = r.sub?.billing_group ?? "";
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  const split = groups.size > 1;
  return (
    <li className={`${card} p-4`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold">{c.name}</p>
          <p className="text-sm text-slate-600 break-all">
            <a href={`tel:${c.mobile}`} className="underline">{c.mobile}</a> · {c.email}
          </p>
          <p className="text-sm text-slate-600">
            {g.rows.length} {g.rows.length === 1 ? "property" : "properties"} · {active.length} active · {money(monthly)}/month for active properties
          </p>
        </div>
        <div className="text-sm text-right">
          <p className="text-slate-600">
            {propertyTypeLabel(c.property_type)} · Source: {sourceLabel(c.source) || "-"}
            {c.referral_code && ` · Promo: ${c.referral_code}`}
          </p>
          <p className="text-slate-500 text-xs">Since {c.created_at.slice(0, 10)}</p>
          <p className="mt-1 flex flex-wrap justify-end gap-3 text-xs">
            {c.hubspot_contact_id ? <a className="underline text-res-teal-dark" target="_blank" rel="noreferrer" href={hubspotRecordUrl("contact", c.hubspot_contact_id)}>HubSpot contact</a> : <span className="text-amber-700">Not in HubSpot yet</span>}
            <Link className="underline text-res-teal-dark" href={`/admin/residential/customers/${c.id}/view`}>View as customer</Link>
          </p>
        </div>
      </div>
      {[...groups.entries()].map(([name, list]) => (
        <div key={name} className={split ? "mt-4 rounded-xl border border-slate-200 p-3" : "mt-3"}>
          {split && (
            <p className="text-sm font-semibold">
              {name || "Main account"} · {money(list.filter((r) => r.status === "active").reduce((n, r) => n + Number(r.sub?.price ?? 0), 0))}/month
            </p>
          )}
          <ul>
            {list.map((r) => <Property key={r.id} r={r} />)}
          </ul>
        </div>
      ))}
    </li>
  );
}

function Property({ r }: { r: CustomerLine }) {
  // Changing a status or adding a pause here never touches Stripe.
  const live = liveStripeSub(r.sub);
  // Editable until Stripe bills it. Sign-ups in Approvals keep the price the customer agreed to.
  const terms = !!r.sub && !live && !signupBilled(r.sub.status);
  const stopped = r.status === "cancelled" || r.status === "paused";
  const today = todaySD();
  const pausing = r.pauses.some((p) => p.end_date >= today);
  return (
    <li className="border-t border-slate-100 py-2 text-sm">
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1.4fr)_auto] items-center">
        <div className="min-w-0">
          <p className="font-medium">{r.street}, {r.city} {r.zip}</p>
          {r.access_flags.length > 0 && <p className="text-xs text-slate-600">{r.access_flags.map(accessFlagLabel).join(", ")}</p>}
        </div>
        <div className="text-slate-700">
          {r.trash_day} · {r.bins} bins · {planById(r.sub?.plan ?? "")?.name} {r.sub?.price ? money(Number(r.sub.price)) : ""}
          {r.sub?.start_date && <span className="block text-xs text-slate-500">Starts {r.sub.start_date}</span>}
          {r.hubspot_deal_id && (
            <a className="block text-xs underline text-res-teal-dark" target="_blank" rel="noreferrer" href={hubspotRecordUrl("deal", r.hubspot_deal_id)}>HubSpot deal</a>
          )}
        </div>
        <form action={setAddressStatus} className="flex items-center gap-2 sm:justify-end">
          <Badge value={r.status} />
          <input type="hidden" name="address_id" value={r.id} />
          <select name="status" defaultValue={r.status} className={field} aria-label={`Change status for ${r.street}`}>
            {STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
          </select>
          <button className={btnGhost}>Set</button>
        </form>
      </div>
      {["awaiting_approval", "approving"].includes(r.sub?.status ?? "") && (
        <p className="mt-2 text-amber-800">Card saved, not charged. <Link href="/admin/residential/approvals" className="font-semibold underline">Approve or decline it</Link></p>
      )}
      {live && (stopped || pausing) && (
        <p role="alert" className="mt-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-red-900">
          <strong>Stripe is still charging for this property.</strong>{" "}
          {r.status === "cancelled"
            ? "Cancel it in Stripe. If the subscription covers other properties, remove only this one's line."
            : `We tell customers there's no charge while paused${stopped ? "" : ` (${r.pauses.filter((p) => p.end_date >= today).map((p) => `${p.start_date} to ${p.end_date}`).join(", ")})`}. Pause it in Stripe, or credit the paused pickups.`}{" "}
          <a href={stripeSubUrl(live)} target="_blank" rel="noreferrer" className="font-semibold underline">Open in Stripe</a>
        </p>
      )}
      <details className="mt-1">
        <summary className="cursor-pointer text-xs text-slate-600">Pauses ({r.pauses.length}), notes{terms && ", price and start date"}</summary>
        {r.access_notes && <p className="mt-2 text-slate-700">Notes: {r.access_notes}</p>}
        <ul className="mt-2 space-y-1">
          {r.pauses.map((p) => (
            <li key={p.id} className="flex items-center gap-3">
              {p.start_date} to {p.end_date}
              <form action={deletePause}>
                <input type="hidden" name="id" value={p.id} />
                <button className="text-red-700 underline text-xs">Remove</button>
              </form>
            </li>
          ))}
        </ul>
        <form action={addPause} className="mt-2 flex flex-wrap items-center gap-2">
          <input type="hidden" name="address_id" value={r.id} />
          <input type="date" name="start_date" required className={field} aria-label={`Pause start for ${r.street}`} />
          <span>to</span>
          <input type="date" name="end_date" required className={field} aria-label={`Pause end for ${r.street}`} />
          <button className={btnGhost}>Add pause</button>
        </form>
        {terms && (
          <form action={setServiceTerms} className="mt-2 flex flex-wrap items-center gap-2">
            <input type="hidden" name="address_id" value={r.id} />
            <label className="flex items-center gap-2">Price a month $
              <input type="number" name="price" min="0.01" step="0.01" required defaultValue={r.sub?.price ? Number(r.sub.price) : ""} className={`${field} w-28`} />
            </label>
            <label className="flex items-center gap-2">Starts
              <input type="date" name="start_date" defaultValue={r.sub?.start_date ?? ""} className={field} />
            </label>
            <button className={btnGhost}>Save</button>
          </form>
        )}
      </details>
    </li>
  );
}
