import { requireAdmin } from "@/lib/residential/admin-auth";
import { db, must, type AddressRow, type CustomerRow } from "@/lib/residential/db";
import { planById, planPrice, residential } from "@/config/residential";
import { cardLinkUrl } from "@/lib/residential/quote-card";
import { setQuotePrice, acceptQuote, declineQuote } from "../actions";
import { Badge, btn, btnGhost, card, field, SetupNotice } from "../ui";

type QuoteLine = {
  id: string;
  reason: string;
  plan: string | null;
  status: string;
  quoted_price: number | null;
  created_at: string;
  address: AddressRow & { customer: CustomerRow };
};

export default async function QuotesPage({ searchParams }: { searchParams: Promise<{ all?: string; accepted?: string; row?: string }> }) {
  await requireAdmin();
  const { all, accepted, row } = await searchParams;
  const cardLink = row && /^[0-9a-f-]{36}$/i.test(row) ? cardLinkUrl(row) : null;
  let quotes: QuoteLine[];
  try {
    let q = db().from("res_quote_requests").select("*, address:res_addresses(*, customer:res_customers(*))").order("created_at", { ascending: false });
    if (!all) q = q.in("status", ["open", "quoted"]);
    quotes = must(await q) as QuoteLine[];
  } catch (e) {
    return <SetupNotice error={e} />;
  }

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold">Quote requests <span className="text-slate-500 font-medium">({quotes.length})</span></h1>
          <p className="text-sm text-slate-500">Sign-ups whose access details need a custom price before service starts; the reason is on each one. Set the price here.</p>
        </div>
        <a href={all ? "?" : "?all=1"} className={btnGhost}>{all ? "Open only" : "Show all"}</a>
      </div>
      {accepted && (
        <div role="status" className={`rounded-xl px-4 py-3 text-sm ${accepted === "sent" ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"}`}>
          {accepted === "off" ? (
            <p>Accepted. This customer isn&apos;t billed by saved card, so set the property to active on the Customers tab when service should start.</p>
          ) : (
            <>
              <p>
                {accepted === "sent" ? "Accepted. We emailed the customer a link to save a card." : "Accepted, but the email with their card link didn't send. Text them the link below."} Once they do, approve the property on the Approvals tab. It isn&apos;t on a route until then.
              </p>
              {cardLink && <p className="mt-1 break-all">Their link: <span className="font-mono text-xs">{cardLink}</span></p>}
            </>
          )}
        </div>
      )}
      {quotes.length === 0 && <p className={`${card} p-4 text-slate-500`}>No open quote requests.</p>}
      <ul className="space-y-3">
        {quotes.map((q) => {
          const a = q.address;
          const plan = planById(q.plan ?? "weekly");
          const listPrice = plan ? planPrice(plan, a.bins) : null;
          const sms = q.quoted_price
            ? `Hi ${a.customer.name.split(" ")[0]}, this is Valet Waste Disposal. For ${a.street}, your price is $${q.quoted_price}/month for ${a.bins} bins. Reply YES to start.`
            : "";
          return (
            <li key={q.id} className={`${card} p-4 grid gap-3 lg:grid-cols-[1fr_auto]`}>
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-semibold">{a.street}, {a.zip}</p>
                  <Badge value={q.status} />
                </div>
                <p className="text-sm">{a.customer.name} · <a href={`tel:${a.customer.mobile}`} className="underline">{a.customer.mobile}</a> · {a.customer.email}</p>
                <p className="text-sm mt-1"><span className="font-semibold">Why:</span> {q.reason}</p>
                <p className="text-sm text-slate-600">{a.trash_day} · {a.bins} bins · {plan?.name} (list ${listPrice})</p>
                {a.access_notes && <p className="text-sm text-slate-600">Notes: {a.access_notes}</p>}
                {sms && (
                  <a href={`sms:${a.customer.mobile}?&body=${encodeURIComponent(sms)}`} className="mt-2 inline-block text-sm font-semibold text-res-teal-dark underline">
                    Text the price
                  </a>
                )}
              </div>
              {(q.status === "open" || q.status === "quoted") && (
                <div className="flex flex-col gap-2 items-start">
                  <form action={setQuotePrice} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={q.id} />
                    <span className="text-sm">$</span>
                    <input name="price" type="number" min="1" step="0.01" required defaultValue={q.quoted_price ?? listPrice ?? ""} className={`${field} w-24`} aria-label="Monthly price" />
                    <button className={btn}>{q.quoted_price ? "Update price" : "Set price"}</button>
                  </form>
                  {q.quoted_price && (
                    <div className="flex gap-2">
                      <form action={acceptQuote}>
                        <input type="hidden" name="id" value={q.id} />
                        <button className={btn}>Customer accepted</button>
                      </form>
                      <form action={declineQuote}>
                        <input type="hidden" name="id" value={q.id} />
                        <button className={btnGhost}>Declined</button>
                      </form>
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {!residential.payments.enabled && (
        <p className="text-xs text-slate-500">Payments are off, so there is no checkout link yet. Text the price, then mark the answer here.</p>
      )}
    </div>
  );
}
