import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/**
 * SSRF guard for fetching Client ID Metadata Documents: the client_id URL is
 * attacker-chosen, so it must never reach internal services. Pure module.
 */

/** True for addresses that are routable on the public internet. */
export function isPublicAddress(ip: string): boolean {
  const version = isIP(ip);

  if (version === 4) {
    const [a, b] = ip.split(".").map(Number);

    return !(
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) || // CGNAT
      (a === 169 && b === 254) || // link-local, cloud metadata
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224 // multicast, reserved, broadcast
    );
  }

  if (version === 6) {
    const v6 = ip.toLowerCase();

    // IPv4-mapped (::ffff:10.0.0.1) → check the embedded IPv4 address.
    const mapped = v6.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);

    if (mapped) {
      return isPublicAddress(mapped[1]);
    }

    return !(
      v6 === "::" ||
      v6 === "::1" ||
      v6.startsWith("fc") ||
      v6.startsWith("fd") || // unique local
      /^fe[89ab]/.test(v6) || // link-local
      v6.startsWith("ff") // multicast
    );
  }

  return false;
}

/**
 * Validates a URL we're about to fetch: https, default port, a hostname (not an
 * IP literal) that resolves only to public addresses.
 *
 * Note: a DNS rebind between this check and the fetch is still possible in theory;
 * the fetch itself disallows redirects and is size- and time-limited.
 */
export async function assertPublicHttpsUrl(raw: string): Promise<URL> {
  const url = new URL(raw);

  if (url.protocol !== "https:" || url.port || url.username || url.password || isIP(url.hostname.replace(/^\[|\]$/g, ""))) {
    throw new Error("client_id must be an https URL with a public hostname");
  }

  const addresses = await lookup(url.hostname, { all: true });

  if (!addresses.length || !addresses.every((a) => isPublicAddress(a.address))) {
    throw new Error("client_id host does not resolve to a public address");
  }

  return url;
}
