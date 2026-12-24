import { NextResponse, type NextRequest } from "next/server";
import { SAVE_UNSENT_FORMS } from "@/lib/client/form-draft";
import { db, must } from "@/lib/residential/db";
import { isEmail, str } from "@/lib/residential/request";

// Contact details of a form someone started (lib/client/form-draft.ts). { done: true } means they
// sent it, so the saved copy goes. /api/cron/unfinished alerts Adil about the ones left over.
const FORMS = ["contact", "trial", "signup", "waitlist", "quote"];
const tenDigits = (v: string) => v.replace(/\D/g, "").slice(-10);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: NextRequest) {
  if (!SAVE_UNSENT_FORMS) return NextResponse.json({ error: "off" }, { status: 404 });
  const b = await req.json().catch(() => null);
  const id = str(b?.id, 40);
  const done = b?.done === true;
  if ((!UUID.test(id) && !(done && !id)) || !FORMS.includes(b?.form)) return NextResponse.json({ error: "bad request" }, { status: 400 });
  try {
    if (done) {
      // Also earlier tries by the same person that weren't alerted yet (a reload starts a new draft,
      // and the first one may only have had a phone number).
      const email = str(b.email, 200).toLowerCase();
      const phone = tenDigits(str(b.phone, 40));
      const open = must(await db().from("res_form_drafts").select("id, email, phone").is("alerted_at", null)) as { id: string; email: string | null; phone: string | null }[];
      const gone = open.filter((d) => d.id === id || (email && d.email === email) || (phone.length === 10 && tenDigits(d.phone ?? "") === phone)).map((d) => d.id);
      if (id && !gone.includes(id)) gone.push(id);
      if (gone.length) must(await db().from("res_form_drafts").delete().in("id", gone).select("id"));
      return NextResponse.json({ ok: true });
    }
    const email = str(b.email, 200).toLowerCase();
    const phone = str(b.phone, 40);
    if (!isEmail(email) && phone.replace(/\D/g, "").length < 10) return NextResponse.json({ error: "bad request" }, { status: 400 });
    must(
      await db()
        .from("res_form_drafts")
        .upsert({
          id,
          form: b.form,
          name: str(b.name, 120) || null,
          email: isEmail(email) ? email : null,
          phone: phone || null,
          address: str(b.address, 200) || null,
          updated_at: new Date().toISOString(),
        })
        .select("id"),
    );
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[form-draft]", e);
    return NextResponse.json({ error: "not saved" }, { status: 500 });
  }
}
