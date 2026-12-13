import { handleMcp } from "@/lib/mcp/server";
import { siteForHost } from "@/lib/sites";

// The public, read-only MCP server (lib/mcp/server.ts). POST only; Next answers 405 to anything else.
export function POST(req: Request) {
  return handleMcp(req, siteForHost(req.headers.get("x-forwarded-host") ?? req.headers.get("host")));
}
