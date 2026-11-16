import "server-only";
import { Resolver } from "node:dns/promises";
import { Semaphore } from "./limit";

/**
 * Why `Resolver` and not `dns.lookup`:
 * dns.lookup() goes through getaddrinfo on libuv's threadpool (4 threads by default) —
 * 500 lookups would queue behind each other. `Resolver` uses c-ares, which is fully
 * async on the event loop and multiplexes hundreds of UDP queries concurrently.
 *
 * We ask for NS records: a delegated (registered) domain always has NS in the TLD zone.
 */
const SERVERS = (process.env.DNS_SERVERS ?? "1.1.1.1,8.8.8.8,1.0.0.1,8.8.4.4")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const resolvers = SERVERS.map((s) => {
  const r = new Resolver({ timeout: 1200, tries: 1 });
  r.setServers([s]);
  return r;
});

let rr = 0;
const gate = new Semaphore(Number(process.env.DNS_CONCURRENCY ?? 256));

export type DnsSignal = "registered" | "nxdomain" | "unknown";

async function resolveNsOnce(r: Resolver, domain: string): Promise<DnsSignal | "retry"> {
  try {
    const ns = await r.resolveNs(domain);
    return ns.length ? "registered" : "unknown";
  } catch (e) {
    const code = (e as NodeJS.ErrnoException).code;
    if (code === "ENOTFOUND") return "nxdomain"; // NXDOMAIN
    if (code === "ETIMEOUT" || code === "ECONNREFUSED" || code === "ESERVFAIL") return "retry";
    // ENODATA (name exists without NS) etc. → let RDAP/WHOIS decide.
    return "unknown";
  }
}

export function dnsCheck(domain: string): Promise<DnsSignal> {
  return gate.run(async () => {
    const i = rr++;
    let res = await resolveNsOnce(resolvers[i % resolvers.length], domain);
    // Public resolvers occasionally drop bursts — retry once on a different upstream.
    if (res === "retry" && resolvers.length > 1) res = await resolveNsOnce(resolvers[(i + 1) % resolvers.length], domain);
    return res === "retry" ? "unknown" : res;
  });
}
