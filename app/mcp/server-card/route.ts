import { serverCard, publicJson } from "@/lib/mcp/server";
import { siteForHost } from "@/lib/sites";

export function GET(req: Request) {
  return publicJson(serverCard(siteForHost(req.headers.get("x-forwarded-host") ?? req.headers.get("host"))), "application/mcp-server-card+json");
}
