import { z } from "zod";
import { isValidDomain, tldOf } from "../../engine/core/domain.ts";
import { ALL_TLDS } from "../../engine/core/tlds.ts";
import { MAX_DOMAINS } from "./limits.ts";

const SUPPORTED = new Set<string>(ALL_TLDS);

const Body = z.object({ domains: z.array(z.string().max(253)).min(1).max(MAX_DOMAINS) });

/**
 * Validates the JSON body and returns the unique, lower-cased domains we can check.
 * Returns `null` for a malformed body. Domains that are invalid or have an
 * unsupported ending are dropped silently.
 */
export function parseDomains(raw: string): string[] | null {
  let json: unknown = null;
  try {
    json = JSON.parse(raw);
  } catch {
    // falls through to the schema check, which rejects `null`
  }
  const parsed = Body.safeParse(json);
  if (!parsed.success) return null;
  const unique = new Set(parsed.data.domains.map((d) => d.toLowerCase()));
  return [...unique].filter((d) => isValidDomain(d) && SUPPORTED.has(tldOf(d)));
}
