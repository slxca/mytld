import { lookup } from "node:dns/promises";
import { request } from "node:https";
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

export interface PinnedResponse {
  status: number;
  body: string;
}

class SsrfError extends Error {}

export { SsrfError };

/**
 * GETs an https URL with a public hostname, safely:
 *
 *  - the hostname is resolved once; every address must be public,
 *  - the connection is pinned to that answer, so a DNS rebind can't swap it afterwards,
 *  - no redirects, a size cap and a timeout.
 *
 * Throws {@link SsrfError} with a generic message; resolver details never leave the server.
 */
export async function fetchPublicHttps(raw: string, { maxBytes, timeoutMs }: { maxBytes: number; timeoutMs: number }): Promise<PinnedResponse> {
  let url: URL;

  try {
    url = new URL(raw);
  } catch {
    throw new SsrfError("client_id is not a valid URL");
  }

  if (url.protocol !== "https:" || url.port || url.username || url.password || isIP(url.hostname.replace(/^\[|\]$/g, ""))) {
    throw new SsrfError("client_id must be an https URL with a public hostname");
  }

  const addresses = await lookup(url.hostname, { all: true }).catch(() => []);

  if (!addresses.length) {
    throw new SsrfError("client_id host could not be resolved");
  }

  if (!addresses.every((a) => isPublicAddress(a.address))) {
    throw new SsrfError("client_id host does not resolve to a public address");
  }

  return new Promise((resolve, reject) => {
    const fail = (message: string) => reject(new SsrfError(message));

    const req = request(
      url,
      {
        method: "GET",
        headers: { accept: "application/json" },
        timeout: timeoutMs,
        // Pinned: connect to the addresses we validated, never resolve again.
        lookup: (_host, options, callback) => {
          const first = addresses[0];

          if (options.all) {
            (callback as (err: null, all: typeof addresses) => void)(null, addresses);
          } else {
            callback(null, first.address, first.family);
          }
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        let size = 0;

        res.on("data", (chunk: Buffer) => {
          size += chunk.length;

          if (size > maxBytes) {
            req.destroy();
            fail("Client metadata document is too large.");
            return;
          }

          chunks.push(chunk);
        });

        res.on("end", () => resolve({ status: res.statusCode ?? 0, body: Buffer.concat(chunks).toString("utf8") }));
        res.on("error", () => fail("Could not fetch the client metadata document."));
      },
    );

    req.on("timeout", () => {
      req.destroy();
      fail("Could not fetch the client metadata document.");
    });

    req.on("error", () => fail("Could not fetch the client metadata document."));
    req.end();
  });
}
