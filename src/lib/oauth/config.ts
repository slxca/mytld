import { site } from "@/lib/site";

/** my.tld is both the authorization server and the (only) protected resource. */
export const ISSUER = site.url.replace(/\/$/, "");

/** The MCP endpoint. Tokens are bound to it (RFC 8707 `resource`, checked as audience). */
export const RESOURCE = `${ISSUER}/mcp`;

export const SCOPE_CHECK = "domains:check";
export const SCOPES_SUPPORTED = [SCOPE_CHECK] as const;

/** Lifetimes in seconds. */
export const TTL = {
  code: 60,
  access: 60 * 60,
  refresh: 30 * 86_400,
  /** A grant's refresh chain ends after this, however often it rotates. */
  grant: 180 * 86_400,
  /** Re-fetch Client ID Metadata Documents after this. */
  clientMetadata: 86_400,
} as const;

/** Token prefixes, so secret scanners (and our own auth) can tell them apart from API keys. */
export const PREFIX = { access: "mytld_at_", refresh: "mytld_rt_", code: "mytld_ac_" } as const;
