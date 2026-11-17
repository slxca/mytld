import "server-only";
import { OAuthError } from "./errors";

/**
 * HTTP helpers for the OAuth endpoints. They're called by native apps and
 * browser-based clients alike, so they answer CORS preflights for any origin.
 * No cookies are involved, so `*` is safe.
 */

export const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, MCP-Protocol-Version",
  "Access-Control-Max-Age": "86400",
};

const MAX_BODY_BYTES = 16 * 1024;

export function preflight(): Response {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

/** Public, cacheable JSON (discovery documents). */
export function metadataResponse(body: unknown): Response {
  return Response.json(body, { headers: { ...CORS_HEADERS, "Cache-Control": "public, max-age=3600" } });
}

/** Token-style JSON: never cached (RFC 6749 §5.1). */
export function noStoreJson(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { ...CORS_HEADERS, "Cache-Control": "no-store", Pragma: "no-cache" } });
}

export function errorResponse(err: OAuthError): Response {
  return err.toResponse(CORS_HEADERS);
}

/** Reads a form-encoded (spec default) or JSON body as flat string fields. */
export async function readParams(req: Request): Promise<Record<string, string>> {
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    throw new OAuthError("invalid_request", "Request body too large.", 413);
  }

  const raw = await req.text();

  if (raw.length > MAX_BODY_BYTES) {
    throw new OAuthError("invalid_request", "Request body too large.", 413);
  }

  const type = req.headers.get("content-type") ?? "";

  if (type.includes("application/json")) {
    let json: unknown;

    try {
      json = JSON.parse(raw);
    } catch {
      throw new OAuthError("invalid_request", "Body is not valid JSON.");
    }

    if (!json || typeof json !== "object" || Array.isArray(json)) {
      throw new OAuthError("invalid_request", "Body must be a JSON object.");
    }

    return Object.fromEntries(Object.entries(json).filter((e): e is [string, string] => typeof e[1] === "string"));
  }

  return Object.fromEntries(new URLSearchParams(raw));
}

/** Reads a JSON body (client registration), size-limited. */
export async function readJson(req: Request): Promise<unknown> {
  const raw = await req.text();

  if (raw.length > MAX_BODY_BYTES) {
    throw new OAuthError("invalid_client_metadata", "Request body too large.", 413);
  }

  try {
    return JSON.parse(raw);
  } catch {
    throw new OAuthError("invalid_client_metadata", "Body is not valid JSON.");
  }
}

/** Runs a handler and turns OAuthErrors into spec-shaped error responses. */
export async function handle(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof OAuthError) {
      return errorResponse(err);
    }

    console.error("[oauth]", err);

    return errorResponse(new OAuthError("temporarily_unavailable", "Something went wrong. Please try again.", 500));
  }
}
