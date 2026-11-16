import "server-only";
import net from "node:net";
import { cachedJSON } from "./cache";
import { keyedSemaphore } from "./limit";

/** Raw port-43 query. Resolves with whatever arrived before close/timeout. */
function query(host: string, q: string, timeoutMs = 4000): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    const sock = net.connect({ host, port: 43 });
    sock.setTimeout(timeoutMs);
    sock.on("connect", () => sock.write(q + "\r\n"));
    sock.on("data", (c) => {
      chunks.push(c);
      size += c.length;
      if (size > 64 * 1024) sock.destroy();
    });
    sock.on("timeout", () => sock.destroy(new Error("timeout")));
    sock.on("error", (e) => (size ? resolve(Buffer.concat(chunks).toString("utf8")) : reject(e)));
    sock.on("close", () => resolve(Buffer.concat(chunks).toString("utf8")));
  });
}

/** Well-known overrides; everything else is discovered via whois.iana.org. */
const KNOWN: Record<string, string> = {
  de: "whois.denic.de",
  eu: "whois.eu",
  at: "whois.nic.at",
  io: "whois.nic.io",
  sh: "whois.nic.sh",
  co: "whois.registry.co",
  me: "whois.nic.me",
};

const serverMemo = new Map<string, Promise<string | null>>();

export function whoisServer(tld: string): Promise<string | null> {
  if (KNOWN[tld]) return Promise.resolve(KNOWN[tld]);
  let p = serverMemo.get(tld);
  if (!p) {
    p = cachedJSON(`whois:server:v1:${tld}`, 7 * 86400, async () => {
      const txt = await query("whois.iana.org", tld);
      return txt.match(/^whois:\s*(\S+)/im)?.[1]?.toLowerCase() ?? null;
    }).catch(() => null);
    serverMemo.set(tld, p);
  }
  return p;
}

function formatQuery(tld: string, domain: string): string {
  if (tld === "de") return `-T dn,ace ${domain}`;
  if (tld === "jp") return `${domain}/e`;
  return domain;
}

const NOT_FOUND =
  /(no match|not[ _]found|no data (was )?found|no entries found|nothing found|status:\s*(free|available)|no object found|is free|not registered|not been registered|no such domain|we do not have an entry|no information available|object does not exist|available for registration|does not exist)/i;
const RATE_LIMITED = /(exceeded|too many|quota|try again later|access denied|blacklisted|not permitted|not allowed)/i;
/** "Taken" needs positive evidence — an unparseable reply is "unknown", never a false "taken". */
const REGISTERED =
  /(domain name:|registrar:|registrar\b|creation date|created:|registered:|registration date|status:\s*(active|connect|registered|ok)|nserver:|name servers?:|holder:|registrant)/i;

// WHOIS servers are far stricter than RDAP — keep it low per host.
const perHost = keyedSemaphore(Number(process.env.WHOIS_PER_HOST ?? 3));

export type WhoisAnswer = "available" | "taken" | "unknown";

export async function whoisCheck(tld: string, domain: string): Promise<WhoisAnswer> {
  const server = await whoisServer(tld);
  if (!server) return "unknown";
  return perHost(server).run(async () => {
    try {
      const txt = await query(server, formatQuery(tld, domain));
      if (!txt.trim()) return "unknown";
      if (NOT_FOUND.test(txt)) return "available";
      if (RATE_LIMITED.test(txt)) return "unknown";
      return REGISTERED.test(txt) ? "taken" : "unknown";
    } catch {
      return "unknown";
    }
  });
}
