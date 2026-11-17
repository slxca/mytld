import "server-only";
import type { DomainResult, DomainStatus } from "@mytld/engine";
import { chargeCredits, CREDITS_CONTACT, getCredits, refundCredits } from "@/lib/api-keys";
import { parseQuery } from "@/lib/domain";
import { checkMany } from "@/lib/lookup";
import { trackUsage } from "@/lib/stats";
import { ALL_TLDS } from "@/lib/tlds";
import type { ApiCaller } from "./authenticate";
import { ApiError } from "./errors";

/**
 * The one place where API checks are validated, charged and run.
 * Every checked TLD costs one token, whatever the filter. Invalid input is rejected
 * before anything is charged.
 */

export const FILTERS = ["all", "available", "taken", "unknown"] as const;

export type Filter = (typeof FILTERS)[number];

export function isFilter(value: string): value is Filter {
  return (FILTERS as readonly string[]).includes(value);
}

export interface CheckInput {
  name: string;
  tlds: string[];
}

export interface CheckResultItem {
  domain: string;
  tld: string;
  status: DomainStatus;
  verified: boolean;
  source: DomainResult["source"] | null;
}

export interface CheckResponse {
  domain: string;
  filter: Filter;
  cost: number;
  remaining: number;
  count: number;
  results: CheckResultItem[];
}

const SUPPORTED = new Set(ALL_TLDS);

/* ── input ── */

/**
 * Validates raw input as it arrives from a query string or a tool call.
 * `domain` is a bare name ("hello" or an IDN like "müller"), `tlds` a comma list.
 */
export function parseCheckInput(raw: { domain: string | null; tlds: string | null }, maxTlds: number): CheckInput {
  if (raw.domain === null || raw.tlds === null) {
    throw new ApiError({ status: 400, code: "missing_parameter", message: "Both ?domain and ?tlds are required." });
  }

  const name = parseName(raw.domain);

  if (!name) {
    throw new ApiError({ status: 400, code: "invalid_domain", message: 'Invalid ?domain. Pass the name without TLD, e.g. "hello".' });
  }

  const { tlds, invalid } = parseTlds(raw.tlds);

  if (invalid.length) {
    throw new ApiError({
      status: 400,
      code: "invalid_tld",
      message: "One or more TLDs are invalid or not supported. See https://mytld.dev/tlds.",
      extra: { invalid: invalid.slice(0, 20) },
    });
  }

  if (tlds.length > maxTlds) {
    throw new ApiError({ status: 400, code: "too_many_tlds", message: `At most ${maxTlds} TLDs per request.` });
  }

  return { name, tlds };
}

/** "hello" or an IDN like "müller". No dots, no scheme, nothing else. */
function parseName(raw: string): string | null {
  const value = raw.trim().toLowerCase();

  if (!value || value.length > 63 || !/^[\p{L}\p{N}-]+$/u.test(value)) {
    return null;
  }

  const parsed = parseQuery(value);

  return parsed && parsed.tld === null ? parsed.name : null;
}

function parseTlds(raw: string): { tlds: string[]; invalid: string[] } {
  const items = raw.split(",").map((t) => t.trim().toLowerCase().replace(/^\./, ""));
  const invalid = items.filter((t) => !SUPPORTED.has(t));

  return { tlds: [...new Set(items)], invalid: [...new Set(invalid)] };
}

/* ── run ── */

/**
 * Validates, charges and checks. Throws an {@link ApiError} for bad input or a
 * missing balance; in both cases nothing is charged.
 */
export async function runCheck(
  caller: ApiCaller,
  raw: { domain: string | null; tlds: string | null },
  filter: Filter,
  signal?: AbortSignal,
): Promise<CheckResponse> {
  let input: CheckInput;

  try {
    input = parseCheckInput(raw, caller.settings.maxTldsPerRequest);
  } catch (err) {
    if (err instanceof ApiError) caller.log(err.status, { filter });
    throw err;
  }

  const { name, tlds } = input;
  const cost = tlds.length;

  /* ── charge ── */

  const remaining = await chargeCredits(caller.owner.userId, cost);

  if (remaining === null) {
    const balance = await getCredits(caller.owner.userId);
    caller.log(402, { filter, name, tlds: cost });

    throw new ApiError({
      status: 402,
      code: "insufficient_tokens",
      message: `This request needs ${cost} tokens, you have ${balance}. For more tokens, contact ${CREDITS_CONTACT}.`,
      extra: { required: cost, remaining: balance },
    });
  }

  trackUsage(cost);

  /* ── lookup ── */

  const domains = tlds.map((tld) => `${name}.${tld}`);
  const byDomain = new Map<string, DomainResult>();

  await checkMany(domains, (r) => byDomain.set(r.domain, r), { signal });

  // Tokens pay for answers. A TLD whose registry gave none (blocked, timed out) is refunded.
  const unanswered = domains.filter((d) => !byDomain.get(d)?.verified).length;
  const refunded = signal?.aborted ? cost : unanswered;
  const balance = (await refundCredits(caller.owner.userId, refunded)) ?? remaining;
  const charged = cost - refunded;

  caller.log(200, { filter, name, tlds: cost, cost: charged });

  const results = domains
    .map((domain, i): CheckResultItem => {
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

  return { domain: name, filter, cost: charged, remaining: balance, count: results.length, results };
}
