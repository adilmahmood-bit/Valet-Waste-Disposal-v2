import { requireAdmin } from "@/lib/residential/admin-auth";
import { APPROVING, approvalGroups, type ApprovalItem } from "@/lib/residential/approvals";
import { formatLong } from "@/lib/residential/schedule";
import { accessFlagLabel, money, planById, residential } from "@/config/residential";
import { approveSignup, approveTrial, checkSignupCharge, declineSignup } from "../actions";
import { Badge, card, SetupNotice } from "../ui";
import SubmitButton from "./SubmitButton";

export default async function ApprovalsPage({ searchParams }: { searchParams: Promise<{ msg?: string; err?: string }> }) {
  await requireAdmin();
  const { msg, err } = await searchParams;
  let groups: ApprovalItem[][];
  try {
    groups = await approvalGroups();
  } catch (e) {
    return <SetupNotice error={e} />;
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Approvals <span className="text-slate-500 font-medium">({groups.length})</span></h1>
        <p className="text-sm text-slate-500 max-w-2xl">
          Website sign-ups with a saved card. No card is charged until you approve. Approving charges the card, puts the property on the route and emails the customer. &quot;Approve as a free trial&quot; starts service with the first {residential.freeTrial} free, and Stripe charges the card after that. Declining emails them that they weren&apos;t charged.
        </p>
      </div>
      {msg && <p role="status" className="rounded-xl bg-emerald-100 text-emerald-900 px-4 py-3 text-sm">{msg}</p>}
      {err && <p role="alert" className="rounded-xl bg-red-100 text-red-900 px-4 py-3 text-sm">{err}</p>}
      {groups.length === 0 && <p className={`${card} p-4 text-slate-500`}>Nothing to approve.</p>}
      <ul className="space-y-4">
        {groups.map((items) => (
          <SignupCard key={items[0].row.id} items={items} />
        ))}
      </ul>
    </div>
  );
}

function SignupCard({ items }: { items: ApprovalItem[] }) {
  const c = items[0].a.customer;
  const plan = planById(items[0].row.plan);
  const per = plan?.billing === "monthly" ? "/month" : " one time";
  const waiting = items.filter((i) => i.row.status !== APPROVING);
  const stuck = items.filter((i) => i.row.status === APPROVING);
  return (
    <li className={`${card} p-4 space-y-4`}>
      <div>
        <p className="font-semibold">{c.name}</p>
        <p className="text-sm text-slate-600 break-words">
          <a href={`tel:${c.mobile}`} className="underline">{c.mobile}</a> · {c.email}
        </p>
        <p className="text-sm text-slate-600">{plan?.name ?? items[0].row.plan} · signed up {items[0].row.created_at.slice(0, 10)}</p>
      </div>
      {waiting.length > 0 && (
        <form action={approveSignup} className="space-y-3">
          {waiting.map(({ row, a }) => (
            <label key={row.id} className="flex items-start gap-3 rounded-xl border border-slate-200 p-3 cursor-pointer">
              <input type="checkbox" name="row_id" value={row.id} defaultChecked className="mt-1 h-5 w-5 accent-[#137F8C]" />
              <Property row={row} a={a} per={per} />
            </label>
          ))}
          <div className="flex flex-wrap gap-2">
            <SubmitButton confirm={`Charge ${c.name}'s card for the ticked properties?`}>Approve and charge</SubmitButton>
            {plan?.id === "weekly" && (
              <SubmitButton ghost formAction={approveTrial} confirm={`Start a free trial for the ticked properties? ${c.name}'s card is charged automatically after ${residential.freeTrial}, unless you cancel it in Stripe first.`}>Approve as a free trial</SubmitButton>
            )}
            <SubmitButton ghost formAction={declineSignup} confirm={`Decline the ticked properties? ${c.name} gets an email saying so.`}>Decline</SubmitButton>
          </div>
        </form>
      )}
      {stuck.length > 0 && (
        <form action={checkSignupCharge} className="space-y-3 rounded-xl bg-amber-50 p-3">
          <p className="text-sm">These are being charged now, or Stripe&apos;s answer never came back. This button only looks; it never charges.</p>
          {stuck.map(({ row, a }) => (
            <div key={row.id}>
              <input type="hidden" name="row_id" value={row.id} />
              <Property row={row} a={a} per={per} />
            </div>
          ))}
          <SubmitButton ghost>Check with Stripe</SubmitButton>
        </form>
      )}
    </li>
  );
}

function Property({ row, a, per }: ApprovalItem & { per: string }) {
  return (
    <span className="block min-w-0 text-sm">
      <span className="flex flex-wrap items-center gap-2">
        <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${a.street}, ${a.city}, CA ${a.zip}`)}`} target="_blank" rel="noreferrer" className="text-base font-semibold underline decoration-res-teal underline-offset-4">
          {a.street}, {a.city} {a.zip}
        </a>
        <Badge value={row.status} />
      </span>
      <span className="block text-slate-700">{money(Number(row.price))}{per} · {a.bins} cans · {a.trash_day} pickup{row.start_date ? ` · earliest first service ${formatLong(row.start_date)}` : ""}</span>
      {a.access_flags?.length > 0 && <span className="block text-slate-600">Access: {a.access_flags.map(accessFlagLabel).join(", ")}</span>}
      {a.access_notes && <span className="block text-slate-600">Notes: {a.access_notes}</span>}
    </span>
  );
}
