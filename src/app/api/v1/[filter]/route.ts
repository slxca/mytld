import type { DomainResult } from "@mytld/engine";
import { parseQuery } from "@/lib/domain";
import { ALL_TLDS } from "@/lib/tlds";
import { authenticateKey, chargeCredits, CREDITS_CONTACT, getCredits, logRequest } from "@/lib/api-keys";
import { checkMany } from "@/lib/lookup";
import { clientIp } from "@/lib/client-ip";
import { rateLimit } from "@/lib/ratelimit";
import { getSettings } from "@/lib/settings";
import { trackUsage } from "@/lib/stats";

export const dynamic = "force-dynamic";

/**
 * Public API.
 *
 *   GET /api/v1/{filter}?domain=hello&tlds=com,dev,io
 *   Authorization: Bearer mytld_…
 *
 * {filter}: all | available | taken | unknown (which results are returned).
 * Every checked TLD costs one token, whatever the filter. Invalid input is rejected
 * before anything is charged.
 */

const FILTERS = ["all", "available", "taken", "unknown"] as const;
type Filter = (typeof FILTERS)[number];

const SUPPORTED = new Set(ALL_TLDS);

type ApiError = { status: number; code: string; message: string; extra?: Record<string, unknown> };

function errorResponse({ status, code, message, extra }: ApiError, headers: HeadersInit = {}) {
  return Response.json({ error: { code, message, ...extra } }, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

/** "hello" or an IDN like "müller". No dots, no scheme, nothing else. */
function parseName(raw: string | null): string | null {
  const value = raw?.trim().toLowerCase() ?? "";

  if (!value || value.length > 63 || !/^[\p{L}\p{N}-]+$/u.test(value)) {
    return null;
  }

  const parsed = parseQuery(value);

  return parsed && parsed.tld === null ? parsed.name : null;
}

function parseTlds(raw: string | null): { tlds: string[]; invalid: string[] } {
  const items = (raw ?? "").split(",").map((t) => t.trim().toLowerCase().replace(/^\./, ""));
  const invalid = items.filter((t) => !SUPPORTED.has(t));

  return { tlds: [...new Set(items)], invalid: [...new Set(invalid)] };
}

function validate(params: URLSearchParams, maxTlds: number): ApiError | { name: string; tlds: string[] } {
  const rawDomain = params.get("domain");
  const rawTlds = params.get("tlds");

  if (rawDomain === null || rawTlds === null) {
    return { status: 400, code: "missing_parameter", message: "Both ?domain and ?tlds are required." };
  }

  const name = parseName(rawDomain);

  if (!name) {
    return { status: 400, code: "invalid_domain", message: 'Invalid ?domain. Pass the name without TLD, e.g. "hello".' };
  }

  const { tlds, invalid } = parseTlds(rawTlds);

  if (invalid.length) {
    return {
      status: 400,
      code: "invalid_tld",
      message: "One or more TLDs are invalid or not supported. See https://mytld.dev/tlds.",
      extra: { invalid: invalid.slice(0, 20) },
    };
  }

  if (tlds.length > maxTlds) {
    return { status: 400, code: "too_many_tlds", message: `At most ${maxTlds} TLDs per request.` };
  }

  return { name, tlds };
}

export async function GET(req: Request, { params }: { params: Promise<{ filter: string }> }) {
  const { filter: rawFilter } = await params;

  if (!FILTERS.includes(rawFilter as Filter)) {
    return errorResponse({ status: 404, code: "unknown_filter", message: `Unknown filter. Use one of: ${FILTERS.join(", ")}.` });
  }

  const filter = rawFilter as Filter;
  const settings = await getSettings();

  if (!settings.apiEnabled) {
    return errorResponse({ status: 503, code: "api_disabled", message: "The API is temporarily disabled. Please try again later." }, { "Retry-After": "300" });
  }

  /* ── auth (per-IP limit first, so invalid keys can't hammer the database) ── */

  if (!(await rateLimit(`api-ip:${clientIp(req.headers)}`, 120, 60))) {
    return errorResponse({ status: 429, code: "rate_limited", message: "Too many requests." }, { "Retry-After": "60" });
  }

  const owner = await authenticateKey(req.headers.get("authorization"));

  if (!owner) {
    return errorResponse(
      { status: 401, code: "unauthorized", message: "Missing or invalid API key. Send it as 'Authorization: Bearer mytld_…'." },
      { "WWW-Authenticate": "Bearer" },
    );
  }

  if (owner.banned) {
    return errorResponse({ status: 403, code: "forbidden", message: "This account is suspended." });
  }

  if (!owner.apiEnabled) {
    return errorResponse({ status: 403, code: "api_access_disabled", message: "API access is disabled for this account. Contact hello@mytld.dev." });
  }

  const rateLimitPerMin = owner.rateLimit ?? settings.apiRateLimit;

  const log = (status: number, extra: { name?: string | null; tlds?: number; cost?: number } = {}) =>
    logRequest({ userId: owner.userId, keyId: owner.keyId, filter, name: extra.name ?? null, tlds: extra.tlds ?? 0, cost: extra.cost ?? 0, status });

  /* ── rate limit (per account, no tokens used) ── */

  if (!(await rateLimit(`api:${owner.userId}`, rateLimitPerMin, 60))) {
    log(429);
    return errorResponse({ status: 429, code: "rate_limited", message: `At most ${rateLimitPerMin} requests per minute.` }, { "Retry-After": "60" });
  }

  /* ── input (rejected before charging) ── */

  const input = validate(new URL(req.url).searchParams, settings.maxTldsPerRequest);

  if ("code" in input) {
    log(input.status);
    return errorResponse(input);
  }

  const { name, tlds } = input;
  const cost = tlds.length;

  /* ── charge ── */

  const remaining = await chargeCredits(owner.userId, cost);

  if (remaining === null) {
    const balance = await getCredits(owner.userId);
    log(402, { name, tlds: cost });

    return errorResponse({
      status: 402,
      code: "insufficient_tokens",
      message: `This request needs ${cost} tokens, you have ${balance}. For more tokens, contact ${CREDITS_CONTACT}.`,
      extra: { required: cost, remaining: balance },
    });
  }

  log(200, { name, tlds: cost, cost });
  trackUsage(cost);

  /* ── lookup ── */

  const domains = tlds.map((tld) => `${name}.${tld}`);
  const byDomain = new Map<string, DomainResult>();

  await checkMany(domains, (r) => byDomain.set(r.domain, r), { signal: req.signal });

  const results = domains
    .map((domain, i) => {
      const r = byDomain.get(domain);

      return {
        domain,
        tld: tlds[i],
        status: r?.status ?? "unknown",
        verified: r?.verified ?? false,
        source: r?.source ?? null,
      };
    })
    .filter((r) => filter === "all" || r.status === filter);

  return Response.json(
    { domain: name, filter, cost, remaining, count: results.length, results },
    {
      headers: {
        "Cache-Control": "no-store",
        "X-Tokens-Cost": String(cost),
        "X-Tokens-Remaining": String(remaining),
      },
    },
  );
}
