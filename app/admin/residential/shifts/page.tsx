import Link from "next/link";
import { requireAdmin } from "@/lib/residential/admin-auth";
import { db, must, type ShiftRow } from "@/lib/residential/db";
import { formatLong, todaySD, addDays } from "@/lib/residential/schedule";
import { collectorFor, cityHolidayShifts } from "@/lib/residential/holidays";
import { checkAddresses, type AddressCheck } from "@/lib/residential/holiday-check";
import { addShift, deleteShift } from "../actions";
import { Badge, btn, card, field, SetupNotice } from "../ui";

export default async function ShiftsPage() {
  await requireAdmin();
  let shifts: ShiftRow[];
  let cities: string[];
  let checks: AddressCheck[];
  try {
    shifts = must(await db().from("res_service_shifts").select("*").gte("date", addDays(todaySD(), -30)).order("date")) as ShiftRow[];
    const addrs = must(await db().from("res_addresses").select("city").in("status", ["active", "signed_up", "paused"])) as { city: string }[];
    checks = await checkAddresses();
    cities = [...new Set(addrs.map((a) => a.city.trim()))].sort();
  } catch (e) {
    return <SetupNotice error={e} />;
  }
  const today = todaySD();
  const horizon = addDays(today, 120);
  const through = Number(today.slice(0, 4)) + 1;

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold">Holiday shifts</h1>
        <p className="text-sm text-slate-600 mt-1">
          City holidays are automatic: each customer&apos;s city follows its hauler&apos;s holidays from the{" "}
          <Link href="/residential/trash-day" className="underline">trash day guide</Link>. A weekday holiday moves that day&apos;s pickup and the rest of the week one day later.
          Add a shift below only for something else, like a storm delay.
        </p>
      </div>

      <section className={`${card} p-4`}>
        <h2 className="font-semibold">Automatic holidays, next 4 months</h2>
        <ul className="mt-2 space-y-2 text-sm">
          {cities.map((city) => {
            const c = collectorFor(city);
            const upcoming = c ? cityHolidayShifts(city, Number(today.slice(0, 4))).filter((h) => h.date >= today && h.date <= horizon) : [];
            return (
              <li key={city}>
                <span className="font-semibold">{city}</span>{" "}
                {c ? (
                  <>
                    <span className="text-slate-500">
                      (<a href={c.lookupUrl} target="_blank" rel="noopener noreferrer" className="underline">{c.name}</a>)
                    </span>
                    : {upcoming.length ? upcoming.map((h) => `${h.name} ${formatLong(h.date)}`).join(" · ") : "none"}
                  </>
                ) : (
                  <span className="text-amber-800">: not in the trash day guide yet, so no automatic holidays. Add its hauler to the guide, or add shifts below.</span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <form action={addShift} className={`${card} p-4 grid gap-3 sm:grid-cols-2`}>
        <label className="text-sm font-semibold">
          Holiday date
          <input type="date" name="date" required className={`${field} mt-1 w-full`} />
        </label>
        <label className="text-sm font-semibold">
          Shift by (days)
          <input type="number" name="shift_days" min="1" max="3" defaultValue="1" className={`${field} mt-1 w-full`} />
        </label>
        <label className="text-sm font-semibold sm:col-span-2">
          ZIPs <span className="font-normal text-slate-500">(leave empty for all)</span>
          <input name="zips" placeholder="92103, 92104" className={`${field} mt-1 w-full`} />
        </label>
        <label className="text-sm font-semibold sm:col-span-2">
          Note
          <input name="note" placeholder="Thanksgiving" className={`${field} mt-1 w-full`} />
        </label>
        <div><button className={btn}>Add shift</button></div>
      </form>

      <ul className="space-y-2">
        {shifts.length === 0 && <li className={`${card} p-4 text-slate-500`}>No upcoming shifts.</li>}
        {shifts.map((s) => (
          <li key={s.id} className={`${card} p-4 flex items-center justify-between gap-3`}>
            <div className="text-sm">
              <p className="font-semibold">{formatLong(s.date)} · +{s.shift_days} day{s.shift_days === 1 ? "" : "s"}</p>
              <p className="text-slate-600">{s.zips.length ? s.zips.join(", ") : "All ZIPs"}{s.note ? ` · ${s.note}` : ""}</p>
            </div>
            <form action={deleteShift}>
              <input type="hidden" name="id" value={s.id} />
              <button className="text-sm text-red-700 underline">Remove</button>
            </form>
          </li>
        ))}
      </ul>

      <section id="addresses" className={`${card} p-4`}>
        <h2 className="font-semibold">Every address, checked through {through}</h2>
        <p className="mt-1 text-sm text-slate-600">
          New addresses are checked as soon as they&apos;re added. These are the pickups that move because of a holiday; routes already use the new day. Holidays on a weekend don&apos;t move pickup.
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-slate-500">
              <tr>
                <th className="p-2">Property</th>
                <th className="p-2">Trash day</th>
                <th className="p-2">Hauler</th>
                <th className="p-2">Pickups that move</th>
              </tr>
            </thead>
            <tbody>
              {checks.map((a) => (
                <tr key={a.id} className="border-t border-slate-100 align-top">
                  <td className="p-2">
                    <span className="font-medium">{a.street}</span>, {a.city} {a.zip}
                    <span className="block text-xs text-slate-500">
                      {a.customer} {a.status !== "active" && <Badge value={a.status} />}
                    </span>
                    {a.problem && <span className="block text-xs font-semibold text-amber-800">{a.problem}</span>}
                  </td>
                  <td className="p-2">{a.trashDay}</td>
                  <td className="p-2">
                    {a.hauler ? (
                      <a href={a.hauler.url} target="_blank" rel="noopener noreferrer" className="underline">{a.hauler.name}</a>
                    ) : (
                      <span className="font-semibold text-amber-800">Unknown</span>
                    )}
                  </td>
                  <td className="p-2">
                    {a.moves.length === 0 ? (
                      <span className="text-slate-500">{a.hauler ? "None" : "Can't tell"}</span>
                    ) : (
                      <ul>
                        {a.moves.map((m) => (
                          <li key={m.from}>
                            {m.name}: {formatLong(m.from)} → <strong>{formatLong(m.to)}</strong>, {m.to.slice(0, 4)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
