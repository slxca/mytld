/**
 * Client IP behind a fixed number of trusted reverse proxies (default 1: Traefik in Coolify).
 *
 * Every trusted proxy appends the address it saw to X-Forwarded-For, so the client is the
 * entry `hops` from the right. Anything further left is client-controlled and ignored.
 * X-Real-IP is never read: nothing guarantees the proxy overwrites it.
 *
 * TRUSTED_PROXY_HOPS=2 behind e.g. Cloudflare + Traefik. 0 ignores forwarding headers
 * (the app is reached directly), so every caller shares the bucket "local".
 */
const HOPS = Math.max(0, Number.parseInt(process.env.TRUSTED_PROXY_HOPS ?? "1", 10) || 0);

export function clientIp(h: Headers): string {
  if (HOPS === 0) return "local";

  const parts = (h.get("x-forwarded-for") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  return parts[parts.length - HOPS] ?? "local";
}
