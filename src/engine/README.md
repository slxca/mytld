# Lookup engine

Fast, honest domain availability checks. Pure TypeScript, no UI or framework code; it lives in this repo as plain source (it used to be the separate `@mytld/engine` package). The app configures it in [`src/server/lookup.ts`](../server/lookup.ts).

- **Fast:** hundreds of parallel DNS queries via c-ares, outside libuv's 4-thread pool. Taken names answer in about 20 ms.
- **Honest:** a missing DNS record does **not** mean a domain is free. A name is `available` only after the registry confirms it via RDAP or WHOIS.
- **Polite:** concurrency limits per registry, pacing that slows down on HTTP 429, `Retry-After` cooldowns shared through the cache store.
- **Pluggable cache:** in-memory by default, Redis adapter included.

> The engine is behavior-critical. Don't change its logic without tests, and never make it report `available` without a registry answer.

## Usage

```ts
import { createEngine, redisStore, TOP_TLDS } from "@/engine";

const engine = createEngine({ store: redisStore(redis) }); // store is optional

await engine.check("example.com");
// → { domain: "example.com", status: "taken", verified: true, source: "dns" }

for await (const r of engine.stream(TOP_TLDS.map((t) => `myidea.${t}`))) {
  console.log(r.domain, r.status);
}

await engine.checkMany(domains, (r) => write(r), { signal });
```

Browser code imports only the side-effect-free helpers (they avoid `node:dns` and `node:net`):

```ts
import { parseQuery, isValidDomain } from "@/lib/domain"; // re-export of core/domain
import { ALL_TLDS } from "@/lib/tlds"; // re-export of core/tlds
```

## Result

```ts
interface DomainResult {
  domain: string;
  status: "available" | "taken" | "unknown";
  verified: boolean; // true = definitive (NS delegation or a registry answer)
  source: "cache" | "dns" | "rdap" | "whois";
  noDns?: boolean; // on "unknown": no DNS record, but no registry confirmed it either
}
```

`unknown` with `noDns: true` is *possibly* free. Show it as "unverified", never as available.

## How a lookup works

1. **Cache:** an in-process L1 cache, then one `mget` on the store for the whole batch.
2. **DNS NS query:** NS records present means **taken**, and that answer is final.
3. **RDAP:** via the IANA bootstrap plus overrides for registries missing from it (`.de`, `.ch`, `.li`). 404 means available, 200 means taken.
4. **WHOIS:** fallback on port 43; servers are discovered via `whois.iana.org`. *Taken* is only reported on positive evidence in the reply.

If the store (Redis) is down, reads count as misses and writes are dropped. Lookups never wait on the cache.

## Layout

| Directory | Contents |
|---|---|
| `core/` | Domain parsing and validation, result types, TLD lists. Browser-safe. |
| `lookup/` | DNS, RDAP (+ IANA bootstrap) and WHOIS (+ parser) clients. |
| `cache/` | Result cache, store interface, memory and Redis stores. |
| `throttle/` | Per-host throttling and semaphores. |
| `engine/` | `createEngine` and its options. |
| `util/` | Small helpers (callback → async iterable). |

## Options

| option | default | |
|---|---|---|
| `store` | `memoryStore()` | results, IANA bootstrap, WHOIS servers, registry cooldowns |
| `keyPrefix` | `""` | prefix for all store keys |
| `dnsServers` | Cloudflare + Google | a local Unbound is ideal in production |
| `dnsConcurrency` | `256` | max in-flight DNS queries |
| `dnsTimeoutMs` | `1200` | |
| `rdapPerHost` | `6` | concurrent requests per RDAP host |
| `rdapRps` | `8` | starting/max requests per second per host, halves on 429 |
| `rdapTimeoutMs` | `4000` | |
| `rdapOverrides` | `.de`, `.ch`, `.li` | `{ tld: baseUrl }` |
| `whoisPerHost` | `3` | |
| `whoisTimeoutMs` | `4000` | |
| `whoisServers` | a few ccTLDs | `{ tld: host }`; others are auto-discovered |
| `ttl` | `{ taken: 21600, available: 600 }` | seconds; only verified answers are cached |
| `fetch` | `globalThis.fetch` | |
| `userAgent` | none | sent to registries |

## Good citizenship

Registries rate-limit, and some block an IP for a full day if you burst them. Keep the defaults unless you know a registry's limits, cache aggressively and don't run bulk scans.
