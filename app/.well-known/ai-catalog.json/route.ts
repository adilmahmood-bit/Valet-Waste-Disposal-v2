import { aiCatalog, publicJson } from "@/lib/mcp/server";
import { siteForHost } from "@/lib/sites";

export function GET(req: Request) {
  return publicJson(aiCatalog(siteForHost(req.headers.get("x-forwarded-host") ?? req.headers.get("host"))), "application/ai-catalog+json");
}
