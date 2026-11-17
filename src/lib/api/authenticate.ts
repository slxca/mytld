import "server-only";
import { authenticateKey, type KeyOwner, logRequest, type RequestSource } from "@/lib/api-keys";
import { clientIp } from "@/lib/client-ip";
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
 * Authenticates "Authorization: Bearer mytld_…" and applies all limits that don't
 * depend on the request's input. Throws an {@link ApiError} otherwise.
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

  const owner = await authenticateKey(headers.get("authorization"));

  if (!owner) {
    throw new ApiError({
      status: 401,
      code: "unauthorized",
      message: "Missing or invalid API key. Send it as 'Authorization: Bearer mytld_…'.",
      headers: { "WWW-Authenticate": "Bearer" },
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
