// Tells Bing (and other IndexNow search engines) which pages to recrawl, for both websites.
// The site already sends changed pages by itself (lib/indexnow.ts); this resends every page.
// Run after a deploy is live:  npm run indexnow   (in PowerShell: npm.cmd run indexnow)
// It reads each live sitemap, so it always submits the current page list. IndexNow takes one host
// per request, so each domain is sent separately. The key file is public/<KEY>.txt, served on both
// domains; search engines fetch it to confirm the sites are ours.

const SITES = ["https://yourdoorstepdisposal.com", "https://valetwastedisposal.com"];
const KEY = "c0c7c63d0437eea7194fa81e06cf8850";

let failed = false;
for (const SITE of SITES) {
  const sitemap = await (await fetch(`${SITE}/sitemap.xml`)).text();
  const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList }),
  });

  // 200 = accepted, 202 = accepted (key check pending). Anything else is an error.
  console.log(`${new URL(SITE).host}: IndexNow ${res.status} ${res.statusText}, ${urlList.length} URLs submitted`);
  if (res.status !== 200 && res.status !== 202) {
    console.log(await res.text());
    failed = true;
  }
}
if (failed) process.exit(1);
