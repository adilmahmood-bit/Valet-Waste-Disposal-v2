import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db, must } from "@/lib/residential/db";
import { turnBackOn } from "@/lib/residential/holiday-alerts";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false } };

const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

// A button, not an instant opt-out: email scanners open links and would unsubscribe people.
async function unsubscribe(form: FormData) {
  "use server";
  const id = form.get("id");
  if (!isId(id)) redirect("/residential/alerts/unsubscribe");
  // The link names one property's row; stopping covers every property under that email.
  const rows = must(await db().from("res_holiday_alerts").select("email").eq("id", id)) as { email: string }[];
  if (rows[0]) must(await db().from("res_holiday_alerts").update({ unsubscribed_at: new Date().toISOString() }).eq("email", rows[0].email).is("unsubscribed_at", null));
  redirect("/residential/alerts/unsubscribe?done=1");
}

// From the "turn alerts back on?" email.
async function resubscribe(form: FormData) {
  "use server";
  const id = form.get("id");
  if (!isId(id)) redirect("/residential/alerts/unsubscribe");
  await turnBackOn(id);
  redirect("/residential/alerts/unsubscribe?on=done");
}

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { id, done, on } = await searchParams;
  if (on) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12 md:py-16">
        <h1 className="text-3xl font-bold">{on === "done" ? "Holiday alerts are on" : "Turn holiday alerts back on?"}</h1>
        {on === "done" ? (
          <p className="mt-3 text-slate-700">We&apos;ll email you a few days before a holiday moves your pickup.</p>
        ) : isId(id) ? (
          <form action={resubscribe} className="mt-6">
            <input type="hidden" name="id" value={id} />
            <button className="rounded-full bg-res-teal-dark px-6 py-3 font-semibold text-white hover:bg-res-navy">Turn alerts on</button>
          </form>
        ) : (
          <p className="mt-3 text-slate-700">This link isn&apos;t complete. Open it again from the email we sent you.</p>
        )}
      </div>
    );
  }
  return (
    <div className="max-w-xl mx-auto px-4 py-12 md:py-16">
      <h1 className="text-3xl font-bold">{done ? "You're unsubscribed" : "Stop holiday alerts?"}</h1>
      {done ? (
        <p className="mt-3 text-slate-700">We won&apos;t send you any more trash holiday alerts.</p>
      ) : isId(id) ? (
        <form action={unsubscribe} className="mt-6">
          <input type="hidden" name="id" value={id} />
          <button className="rounded-full bg-res-teal-dark px-6 py-3 font-semibold text-white hover:bg-res-navy">Unsubscribe</button>
        </form>
      ) : (
        <p className="mt-3 text-slate-700">This link isn&apos;t complete. Open it again from the email we sent you.</p>
      )}
    </div>
  );
}
