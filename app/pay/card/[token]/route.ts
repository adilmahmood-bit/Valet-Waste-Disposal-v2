import { residential } from "@/config/residential";
import { readCardToken } from "@/lib/residential/pay-link";
import { cardPageUrl } from "@/lib/residential/quote-card";

// Reads the token on each click, so it must never be prerendered or cached.
export const dynamic = "force-dynamic";

const page = (msg: string, status: number) =>
  new Response(
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Doorstep Disposal</title><body style="font-family:system-ui,sans-serif;max-width:32rem;margin:4rem auto;padding:0 1rem;line-height:1.5"><p>${msg}</p></body>`,
    { status, headers: { "content-type": "text/html; charset=utf-8" } },
  );

export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const id = readCardToken((await params).token);
  if (!id) return page("This link isn't valid.", 404);
  const help = `Questions? Call or text ${residential.contact.phone}.`;
  try {
    const url = await cardPageUrl(id);
    return url ? Response.redirect(url, 303) : page(`There's nothing left to do here. If you saved your card, we have it. ${help}`, 200);
  } catch (e) {
    console.error("[card link]", e);
    return page(`We couldn't open the card page. ${help}`, 500);
  }
}
