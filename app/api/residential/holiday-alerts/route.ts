import { after, NextResponse, type NextRequest } from "next/server";
import { residential } from "@/config/residential";
import { EMAIL_CONSENT, MAX_ALERT_PROPERTIES } from "@/components/residential/holidayAlertCopy";
import { db, must } from "@/lib/residential/db";
import { alertDays, holidayMoves, isAlertArea, moveLine, propertyLabel, sendConfirm, sendWelcome, type AlertRow } from "@/lib/residential/holiday-alerts";
import { tooMany } from "@/lib/residential/rate-limit";
import { clientIp, isEmail, str } from "@/lib/residential/request";

const bad = (error: string) => NextResponse.json({ error }, { status: 400 });

async function handle(req: NextRequest) {
  const b = await req.json().catch(() => ({}));
  if (str(b.website)) return NextResponse.json({ ok: true }); // a bot filled the hidden field
  const email = str(b.email, 200).toLowerCase();
  const list: unknown[] = Array.isArray(b.properties) ? b.properties : [];
  if (!list.length) return bad("Please add a property.");
  if (list.length > MAX_ALERT_PROPERTIES) return bad(`You can add up to ${MAX_ALERT_PROPERTIES} properties at a time.`);

  // Two properties with the same city and day get the same alert, so they're saved once.
  const properties = new Map<string, { city: string; trash_day: string }>();
  for (const p of list) {
    const { city: c, trashDay: d } = (p && typeof p === "object" ? p : {}) as Record<string, unknown>;
    const city = str(c, 40);
    const trash_day = str(d, 3);
    if (!isAlertArea(city)) return bad("Please choose a city or neighborhood for each property.");
    if (!alertDays.includes(trash_day)) return bad("Please choose a trash day for each property.");
    properties.set(`${city}|${trash_day}`, { city, trash_day });
  }
  if (!isEmail(email)) return bad("Please enter a valid email.");

  const limited = tooMany(req, "holiday-alerts", email);
  if (limited) return limited;

  const rows = must(await db().from("res_holiday_alerts").select("city, trash_day, unsubscribed_at").eq("email", email)) as { city: string; trash_day: string; unsubscribed_at: string | null }[];
  const before = rows.filter((r) => !r.unsubscribed_at);
  // Someone who opted out only gets an email asking whether to turn alerts back on.
  const confirm = rows.length > 0 && !before.length;
  const now = new Date().toISOString();
  const added = [...properties.values()].filter((p) => !before.some((x) => x.city === p.city && x.trash_day === p.trash_day));
  if (added.length) {
    const saved = must(
      await db()
        .from("res_holiday_alerts")
        .upsert(
          added.map((p) => ({
            ...p,
            email,
            consent_text: EMAIL_CONSENT,
            consented_at: now,
            ip: clientIp(req),
            user_agent: req.headers.get("user-agent")?.slice(0, 500) ?? null,
            unsubscribed_at: confirm ? now : null,
          })),
          { onConflict: "email,city,trash_day" },
        )
        .select("id, email"),
    ) as Pick<AlertRow, "id" | "email">[];
    // Lists every property they have on file, including ones added before.
    after(async () => {
      try {
        if (confirm) await sendConfirm(saved[0]);
        else await sendWelcome(must(await db().from("res_holiday_alerts").select("*").eq("email", email).is("unsubscribed_at", null).order("created_at")) as AlertRow[]);
      } catch (e) {
        console.error("[holiday-alerts] welcome", e);
      }
    });
  }
  return NextResponse.json({
    ok: true,
    confirm,
    properties: [...properties.values()].map((p) => ({ label: propertyLabel(p), moves: holidayMoves(p.city, p.trash_day).map(moveLine) })),
  });
}

export async function POST(req: NextRequest) {
  try {
    return await handle(req);
  } catch (e) {
    console.error("[residential:holiday-alerts]", e);
    return NextResponse.json({ error: `Something went wrong on our end. Please call or text ${residential.contact.phone}.` }, { status: 500 });
  }
}
