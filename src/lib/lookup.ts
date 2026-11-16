import "server-only";
import { createEngine, type Engine, redisStore } from "@mytld/engine";
import { redis } from "@/lib/redis";

const num = (v: string | undefined) => (v ? Number(v) : undefined);

function create(): Engine {
  return createEngine({
    store: redis ? redisStore(redis) : undefined,
    dnsServers: process.env.DNS_SERVERS?.split(",").map((s) => s.trim()).filter(Boolean),
    dnsConcurrency: num(process.env.DNS_CONCURRENCY),
    rdapPerHost: num(process.env.RDAP_PER_HOST),
    rdapRps: num(process.env.RDAP_RPS),
    whoisPerHost: num(process.env.WHOIS_PER_HOST),
    userAgent: "my.tld (+https://mytld.dev)",
  });
}

// One engine per process (survives dev hot reloads).
const g = globalThis as unknown as { mytldEngine?: Engine };
export const engine = (g.mytldEngine ??= create());

export const checkMany = engine.checkMany;
