import { readPayToken } from "@/lib/residential/pay-link";
import { clientCheckoutUrl } from "@/lib/residential/client-billing";
import { SITE } from "@/lib/blog";

// Reads the token on each click, so it must never be prerendered or cached.
export const dynamic = "force-dynamic";

const page = (msg: string, status: number) =>
  new Response(
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Valet Waste Disposal</title><body style="font-family:system-ui,sans-serif;max-width:32rem;margin:4rem auto;padding:0 1rem;line-height:1.5"><p>${msg}</p></body>`,
    { status, headers: { "content-type": "text/html; charset=utf-8" } },
  );

export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const pay = readPayToken(token);
  if (!pay) return page("This payment link isn't valid.", 404);

  // Same base as the admin action, so the return page matches what admins see.
  const base = process.env.NODE_ENV === "production" ? SITE : "http://localhost:3000";
  try {
    const { url } = await clientCheckoutUrl(pay.customerId, `${base}/account?tab=billing`, pay.group);
    return Response.redirect(url, 303);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.startsWith("Nothing to set up")) return page("You&apos;re all set. Autopay is already set up for this account.", 200);
    console.error("pay link", e);
    return page("We couldn't open the payment page. Please contact Valet Waste Disposal.", 500);
  }
}
