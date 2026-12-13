// A small public MCP server (modelcontextprotocol.io) at /mcp on each domain, so AI apps can look up our
// services directly. Every tool is read-only and returns what is already public on the website. Never add
// a tool here that signs someone up, sends a form, takes a payment or reads customer data: there is no
// sign-in. Stateless. Speaks the current protocol (2026-07-28) and the older ones that open with "initialize".
import { describePlace } from "@/components/residential/servedPlaces";
import { siteMarkdown } from "@/lib/llms";
import { DOORSTEP, VALET, siteUrl, type Site } from "@/lib/sites";

const MODERN = "2026-07-28";
const LEGACY = ["2025-11-25", "2025-06-18", "2025-03-26"];
export const PROTOCOL_VERSIONS = [MODERN, ...LEGACY];
export const SERVER_VERSION = "1.0.0";
const META = "io.modelcontextprotocol/";
const MAX_BODY = 32_768;

type Tool = {
  name: string;
  title: string;
  description: string;
  inputSchema: object;
  annotations: { readOnlyHint: true; openWorldHint: false };
  run: (args: Record<string, unknown>) => { text: string; isError?: boolean };
};
const annotations = { readOnlyHint: true, openWorldHint: false } as const;

const info = (site: Site, description: string): Tool => ({
  name: "get_service_info",
  title: "Service information",
  description,
  inputSchema: { type: "object", additionalProperties: false },
  annotations,
  run: () => ({ text: siteMarkdown(site) }),
});

const servers: Record<Site, { name: string; title: string; description: string; tools: Tool[] }> = {
  doorstep: {
    name: "com.yourdoorstepdisposal/service-info",
    title: "Doorstep Disposal",
    description: "Prices, service area and answers for trash can valet in San Diego and North County.",
    tools: [
      info("doorstep", "Get what Doorstep Disposal does (trash cans rolled to the curb and back for San Diego and North County homes and short-term rentals), with current prices, service area, common questions, contact details and the sign-up link."),
      {
        name: "check_service_area",
        title: "Check service area",
        description: "Check whether Doorstep Disposal's trash can valet service covers a ZIP code or city in San Diego County.",
        inputSchema: {
          type: "object",
          properties: { place: { type: "string", maxLength: 60, description: "A 5-digit ZIP code, or a city or neighborhood name" } },
          required: ["place"],
          additionalProperties: false,
        },
        annotations,
        run: ({ place }) =>
          typeof place === "string" && place.length <= 60
            ? { text: describePlace(place) }
            : { text: "Give `place` as a 5-digit ZIP code or a city name.", isError: true },
      },
    ],
  },
  valet: {
    name: "com.valetwastedisposal/service-info",
    title: "Valet Waste Disposal",
    description: "Service details and answers on valet trash for San Diego County apartment communities.",
    tools: [info("valet", "Get what Valet Waste Disposal does (nightly doorstep valet trash for San Diego County apartment communities), with how pricing works, service area, common questions, contact details and the quote link.")],
  },
};

const serverInfo = (site: Site) => ({ name: servers[site].name, title: servers[site].title, version: SERVER_VERSION });
const endpoint = (site: Site) => `${siteUrl(site)}/mcp`;

// Current card format (SEP-2127), at /mcp/server-card.
export const serverCard = (site: Site) => ({
  $schema: "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
  ...serverInfo(site),
  description: servers[site].description,
  websiteUrl: siteUrl(site),
  remotes: [{ type: "streamable-http", url: endpoint(site), supportedProtocolVersions: PROTOCOL_VERSIONS }],
});

// Earlier draft (SEP-1649), at /.well-known/mcp/server-card.json. Hostinger's AI visibility check still looks here.
export const legacyServerCard = (site: Site) => ({
  $schema: "https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json",
  version: "1.0",
  protocolVersion: LEGACY[0],
  serverInfo: serverInfo(site),
  description: servers[site].description,
  documentationUrl: `${siteUrl(site)}/llms.txt`,
  transport: { type: "streamable-http", endpoint: endpoint(site) },
  capabilities: { tools: {} },
  authentication: { required: false, schemes: [] },
  tools: "dynamic",
});

// Lists the card for AI apps that start from the domain name.
export const aiCatalog = (site: Site) => ({
  specVersion: "1.0",
  entries: [
    {
      identifier: `urn:air:${new URL(siteUrl(site)).hostname}:mcp:service-info`,
      type: "application/mcp-server-card+json",
      url: `${endpoint(site)}/server-card`,
    },
  ],
});

export function publicJson(data: object, contentType = "application/json") {
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=3600",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}

type Id = string | number | null;
const reply = (id: Id, result: object) => Response.json({ jsonrpc: "2.0", id, result });
const fail = (id: Id, status: number, code: number, message: string, data?: object) =>
  Response.json({ jsonrpc: "2.0", id, error: { code, message, ...(data && { data }) } }, { status });

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

export async function handleMcp(req: Request, site: Site): Promise<Response> {
  // Other websites' pages may not call this from a visitor's browser. AI apps send no Origin.
  const origin = req.headers.get("origin");
  if (origin && origin !== DOORSTEP && origin !== VALET) return fail(null, 403, -32600, "Origin not allowed");

  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY) return fail(null, 413, -32600, "Request too large");
  const raw = await req.text();
  if (raw.length > MAX_BODY) return fail(null, 413, -32600, "Request too large");
  let msg: unknown;
  try {
    msg = JSON.parse(raw);
  } catch {
    return fail(null, 400, -32700, "Parse error");
  }
  if (!isObject(msg) || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") return fail(null, 400, -32600, "Invalid request");
  if (msg.id === undefined) return new Response(null, { status: 202 }); // a notification: nothing to do
  if (typeof msg.id !== "string" && typeof msg.id !== "number") return fail(null, 400, -32600, "Invalid request id");

  const { id, method } = msg as { id: string | number; method: string };
  const params = isObject(msg.params) ? msg.params : {};
  const meta = isObject(params._meta) ? params._meta : {};
  const server = servers[site];

  const headerVersion = req.headers.get("mcp-protocol-version");
  const metaVersion = meta[`${META}protocolVersion`];
  const requested = metaVersion ?? headerVersion;
  if (method !== "initialize" && requested != null && !PROTOCOL_VERSIONS.includes(String(requested))) {
    return fail(id, 400, -32022, "Unsupported protocol version", { supported: PROTOCOL_VERSIONS, requested: String(requested) });
  }

  const modern = method !== "initialize" && (metaVersion !== undefined || headerVersion === MODERN || method === "server/discover");
  if (modern) {
    if (typeof metaVersion !== "string" || !isObject(meta[`${META}clientCapabilities`])) {
      return fail(id, 400, -32602, "Missing protocolVersion or clientCapabilities in _meta");
    }
    const nameOk = method !== "tools/call" || req.headers.get("mcp-name") === params.name;
    if (headerVersion !== metaVersion || req.headers.get("mcp-method") !== method || !nameOk) {
      return fail(id, 400, -32020, "MCP headers don't match the request body");
    }
  }
  const done = (result: object, cache = false) =>
    reply(id, modern ? { resultType: "complete", ...result, ...(cache && { ttlMs: 3_600_000, cacheScope: "public" }), _meta: { [`${META}serverInfo`]: serverInfo(site) } } : result);

  switch (method) {
    case "server/discover":
      return done({ supportedVersions: PROTOCOL_VERSIONS, capabilities: { tools: {} }, instructions: server.description }, true);
    case "initialize":
      return reply(id, {
        protocolVersion: LEGACY.includes(String(params.protocolVersion)) ? params.protocolVersion : LEGACY[0],
        capabilities: { tools: {} },
        serverInfo: serverInfo(site),
        instructions: server.description,
      });
    case "ping":
      return done({});
    case "tools/list":
      return done({ tools: server.tools.map(({ name, title, description, inputSchema, annotations }) => ({ name, title, description, inputSchema, annotations })) }, true);
    case "tools/call": {
      const tool = server.tools.find((t) => t.name === params.name);
      if (!tool) return fail(id, modern ? 400 : 200, -32602, "Unknown tool");
      const { text, isError = false } = tool.run(isObject(params.arguments) ? params.arguments : {});
      return done({ content: [{ type: "text", text }], isError });
    }
    default:
      return fail(id, modern ? 404 : 200, -32601, "Method not found");
  }
}
