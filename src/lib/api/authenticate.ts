import "server-only";
import { eq } from "drizzle-orm";
import { db, users } from "@/db";
import { authenticateKey, type KeyOwner, logRequest, type RequestSource } from "@/lib/api-keys";
import { clientIp } from "@/lib/client-ip";
import { ISSUER, PREFIX, SCOPE_CHECK } from "@/lib/oauth/config";
import { verifyAccessToken } from "@/lib/oauth/tokens";
import { rateLimit } from "@/lib/ratelimit";
import { getSettings, type Settings } from "@/lib/settings";
import { ApiError } from "./errors";

const IP_LIMIT_PER_MIN = 120;

/** An authenticated, rate-limited API caller. */
export interface ApiCaller {
  owner: KeyOwner;
  settings: Settings;
  source: RequestSource;

  /** Records a request for the usage dashboard. Never throws. */
  log(status: number, extra?: { filter?: string; name?: string | null; tlds?: number; cost?: number }): void;
}

/**
 * RFC 9728 §5.1: tells MCP clients where to find our OAuth metadata. Without it,
 * clients like Claude Code give up with "no OAuth found".
 */
function mcpChallenge(error?: "invalid_token" | "insufficient_scope"): string {
  const parts = [`resource_metadata="${ISSUER}/.well-known/oauth-protected-resource/mcp"`, `scope="${SCOPE_CHECK}"`];

  if (error) parts.unshift(`error="${error}"`);

  return `Bearer ${parts.join(", ")}`;
}

function bearer(headers: Headers): string | null {
  const token = headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];

  return token && token.length <= 200 ? token : null;
}

/**
 * Resolves the caller from an API key or, on /mcp only, an OAuth access token.
 * OAuth tokens are bound to the MCP resource (RFC 8707), so /api/v1 rejects them.
 */
async function identify(headers: Headers, source: RequestSource): Promise<KeyOwner | null> {
  const token = bearer(headers);

  if (source !== "mcp" || !token?.startsWith(PREFIX.access)) {
    return authenticateKey(headers.get("authorization"));
  }

  const grant = await verifyAccessToken(token);

  if (!grant) {
    return null;
  }

  if (!grant.scope.split(" ").includes(SCOPE_CHECK)) {
    throw new ApiError({
      status: 403,
      code: "insufficient_scope",
      message: `This token lacks the ${SCOPE_CHECK} scope. Reconnect the app.`,
      headers: { "WWW-Authenticate": mcpChallenge("insufficient_scope") },
    });
  }

  const [user] = await db
    .select({ bannedAt: users.bannedAt, apiEnabled: users.apiEnabled, rateLimit: users.apiRateLimit })
    .from(users)
    .where(eq(users.id, grant.userId))
    .limit(1);

  if (!user) {
    return null;
  }

  return { keyId: null, grantId: grant.grantId, userId: grant.userId, banned: user.bannedAt !== null, apiEnabled: user.apiEnabled, rateLimit: user.rateLimit };
}

/**
 * Authenticates "Authorization: Bearer …" (API key, or OAuth token on /mcp) and
 * applies all limits that don't depend on the request's input. Throws an
 * {@link ApiError} otherwise.
 *
 * Order matters: the per-IP limit runs before the key lookup, so invalid keys
 * can't hammer the database.
 */
export async function authorize(headers: Headers, { source, filter }: { source: RequestSource; filter: string }): Promise<ApiCaller> {
  const settings = await getSettings();

  if (!settings.apiEnabled) {
    throw new ApiError({
      status: 503,
      code: "api_disabled",
      message: "The API is temporarily disabled. Please try again later.",
      headers: { "Retry-After": "300" },
    });
  }

  if (!(await rateLimit(`api-ip:${clientIp(headers)}`, IP_LIMIT_PER_MIN, 60))) {
    throw new ApiError({ status: 429, code: "rate_limited", message: "Too many requests.", headers: { "Retry-After": "60" } });
  }

  const owner = await identify(headers, source);

  if (!owner) {
    const presented = bearer(headers) !== null;

    throw new ApiError({
      status: 401,
      code: "unauthorized",
      message:
        source === "mcp"
          ? "Sign in with my.tld (OAuth) or send an API key as 'Authorization: Bearer mytld_…'."
          : "Missing or invalid API key. Send it as 'Authorization: Bearer mytld_…'.",
      headers: { "WWW-Authenticate": source === "mcp" ? mcpChallenge(presented ? "invalid_token" : undefined) : "Bearer" },
    });
  }

  if (owner.banned) {
    throw new ApiError({ status: 403, code: "forbidden", message: "This account is suspended." });
  }

  if (!owner.apiEnabled) {
    throw new ApiError({ status: 403, code: "api_access_disabled", message: "API access is disabled for this account. Contact hello@mytld.dev." });
  }

  const caller: ApiCaller = {
    owner,
    settings,
    source,

    log(status, extra = {}) {
      logRequest({
        userId: owner.userId,
        keyId: owner.keyId,
        grantId: owner.grantId,
        source,
        filter: extra.filter ?? filter,
        name: extra.name ?? null,
        tlds: extra.tlds ?? 0,
        cost: extra.cost ?? 0,
        status,
      });
    },
  };

  // Per account. Costs no tokens, but is logged so users see why they were throttled.
  const perMinute = owner.rateLimit ?? settings.apiRateLimit;

  if (!(await rateLimit(`api:${owner.userId}`, perMinute, 60))) {
    caller.log(429);

    throw new ApiError({
      status: 429,
      code: "rate_limited",
      message: `At most ${perMinute} requests per minute.`,
      headers: { "Retry-After": "60" },
    });
  }

  return caller;
}
