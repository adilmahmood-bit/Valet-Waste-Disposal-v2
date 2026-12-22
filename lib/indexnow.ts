import { db, must } from "@/lib/residential/db";
import { DOORSTEP, VALET } from "@/lib/sites";

// Tells Bing (and the other IndexNow search engines) about pages that are new, changed or gone, on
// both websites. Runs by itself: shortly after the server starts with a new deploy (instrumentation.ts)
// and every morning (app/api/cron/holiday-alerts), which also catches blog posts that go live by date.
// It compares each live sitemap with what was last sent, so a page is sent again only when its
// lastmod date in app/sitemap.ts moves. To resend everything by hand: npm run indexnow

// Served as public/<KEY>.txt on both domains; search engines fetch it to confirm the sites are ours.
const KEY = "c0c7c63d0437eea7194fa81e06cf8850";

type Sent = Record<string, string>; // page address -> lastmod when last sent

async function submitSite(site: string) {
  const host = new URL(site).host;
  const res = await fetch(`${site}/sitemap.xml`, { cache: "no-store", signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`sitemap returned ${res.status}`);
  const live: Sent = {};
  for (const [, entry] of (await res.text()).matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const url = entry.match(/<loc>([^<]+)<\/loc>/)?.[1];
    if (url) live[url] = entry.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1] ?? "";
  }
  // An empty sitemap means something is broken, not that every page is gone.
  if (!Object.keys(live).length) throw new Error("sitemap has no pages");

  const key = `indexnow_${host}`;
  const row = must(await db().from("res_app_state").select("value").eq("key", key).maybeSingle()) as { value: Sent } | null;
  const before = row?.value ?? {};
  const urlList = [
    ...Object.keys(live).filter((u) => live[u] !== before[u]),
    ...Object.keys(before).filter((u) => !(u in live)), // gone: Bing checks them and drops them
  ];
  if (!urlList.length) return 0;

  const sent = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key: KEY, keyLocation: `${site}/${KEY}.txt`, urlList }),
    signal: AbortSignal.timeout(20_000),
  });
  // 200 = accepted, 202 = accepted (key check pending). Not saved otherwise, so the next run retries.
  if (sent.status !== 200 && sent.status !== 202) throw new Error(`IndexNow returned ${sent.status}`);
  must(await db().from("res_app_state").upsert({ key, value: live, updated_at: new Date().toISOString() }));
  return urlList.length;
}

// Never throws: a search engine hiccup must not break whatever called it.
export async function submitChangedPages() {
  for (const site of [DOORSTEP, VALET]) {
    try {
      console.log(`[indexnow] ${new URL(site).host}: ${await submitSite(site)} pages sent`);
    } catch (e) {
      console.error(`[indexnow] ${new URL(site).host} failed`, e instanceof Error ? e.message : e);
    }
  }
}
