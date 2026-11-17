import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createMytldMcpServer } from "@mytld/mcp";
import { authorize } from "@/lib/api/authenticate";
import { ApiError } from "@/lib/api/errors";
import { serviceBackend } from "@/lib/api/mcp-backend";

export const dynamic = "force-dynamic";

/**
 * Remote MCP endpoint (Streamable HTTP, stateless).
 *
 *   POST https://mytld.dev/mcp
 *   Authorization: Bearer mytld_…
 *
 * Every request builds a fresh server + transport, so nothing is kept between
 * requests and the endpoint scales like any other route. Tools bill exactly like
 * the public API (one token per checked TLD).
 */

const MAX_BODY_BYTES = 32 * 1024;

const JSON_HEADERS = { "Content-Type": "application/json", "Cache-Control": "no-store" };

export async function POST(req: Request): Promise<Response> {
  /* ── body (bounded, parsed once) ── */

  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    return rpcError(413, -32600, "Request body too large.");
  }

  const raw = await req.text();

  if (raw.length > MAX_BODY_BYTES) {
    return rpcError(413, -32600, "Request body too large.");
  }

  let body: unknown;

  try {
    body = JSON.parse(raw);
  } catch {
    return rpcError(400, -32700, "Parse error.");
  }

  /* ── auth (same checks and limits as the API) ── */

  let caller;

  try {
    caller = await authorize(req.headers, { source: "mcp", filter: "mcp" });
  } catch (err) {
    if (err instanceof ApiError) {
      return rpcError(err.status, -32001, err.message, err.headers);
    }

    throw err;
  }

  /* ── handle ── */

  const server = createMytldMcpServer(serviceBackend(caller));

  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined, // stateless
    enableJsonResponse: true,
  });

  await server.connect(transport);

  const response = await transport.handleRequest(req, { parsedBody: body });

  response.headers.set("Cache-Control", "no-store");

  return response;
}

/** Stateless: there is no SSE stream to open and no session to delete. */
export function GET(): Response {
  return rpcError(405, -32000, "Method not allowed. Send JSON-RPC via POST.", { Allow: "POST" });
}

export function DELETE(): Response {
  return rpcError(405, -32000, "Method not allowed. This server is stateless.", { Allow: "POST" });
}

function rpcError(status: number, code: number, message: string, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify({ jsonrpc: "2.0", error: { code, message }, id: null }), {
    status,
    headers: { ...JSON_HEADERS, ...headers },
  });
}
