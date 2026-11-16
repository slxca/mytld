import "server-only";
import type { DomainResult } from "@/lib/domain";
import { redis, redisReady } from "@/lib/redis";

const PREFIX = "dom:v2:";
type Cached = Omit<DomainResult, "domain" | "source">;

/** Small in-process TTL cache: L1 in front of Redis, and the fallback when Redis is down. */
class MemoryTTL<V> {
  private map = new Map<string, { v: V; exp: number }>();
  constructor(private readonly maxEntries: number) {}
  get(k: string): V | undefined {
    const e = this.map.get(k);
    if (!e) return undefined;
    if (e.exp < Date.now()) {
      this.map.delete(k);
      return undefined;
    }
    return e.v;
  }
  set(k: string, v: V, ttlSec: number) {
    if (this.map.size >= this.maxEntries) {
      // Map iterates in insertion order → drop the oldest ~10%.
      let n = Math.ceil(this.maxEntries / 10);
      for (const key of this.map.keys()) {
        this.map.delete(key);
        if (--n <= 0) break;
      }
    }
    this.map.set(k, { v, exp: Date.now() + ttlSec * 1000 });
  }
}

const g = globalThis as unknown as { domL1?: MemoryTTL<Cached> };
const l1 = (g.domL1 ??= new MemoryTTL<Cached>(50_000));

export function ttlFor(r: Cached): number {
  if (r.status === "unknown" || !r.verified) return 0;
  return r.status === "taken" ? 6 * 3600 : 600;
}

/** Batched read: L1 first, then one MGET for the rest. */
export async function getMany(domains: string[]): Promise<Map<string, Cached>> {
  const out = new Map<string, Cached>();
  const misses: string[] = [];
  for (const d of domains) {
    const hit = l1.get(d);
    if (hit) out.set(d, hit);
    else misses.push(d);
  }
  if (misses.length && redis && redisReady()) {
    try {
      const vals = await redis.mget(misses.map((d) => PREFIX + d));
      vals.forEach((v, i) => {
        if (!v) return;
        const parsed = JSON.parse(v) as Cached;
        out.set(misses[i], parsed);
        l1.set(misses[i], parsed, 60);
      });
    } catch {
      /* cache is best-effort */
    }
  }
  return out;
}

const pending: [string, string, number][] = [];
let flushScheduled = false;

/** Writes are coalesced into one pipeline per tick. */
export function put(r: DomainResult) {
  const value: Cached = { status: r.status, verified: r.verified };
  // (noDns is only set on uncached "unknown" results)
  const ttl = ttlFor(value);
  if (!ttl) return;
  l1.set(r.domain, value, Math.min(ttl, 600));
  if (!redis) return;
  pending.push([PREFIX + r.domain, JSON.stringify(value), ttl]);
  if (flushScheduled) return;
  flushScheduled = true;
  setImmediate(() => {
    flushScheduled = false;
    const batch = pending.splice(0);
    if (!batch.length || !redisReady()) return;
    const p = redis!.pipeline();
    for (const [k, v, t] of batch) p.set(k, v, "EX", t);
    p.exec().catch(() => {});
  });
}

/** Generic JSON cache helper (bootstrap files, whois server discovery). */
export async function cachedJSON<T>(key: string, ttlSec: number, load: () => Promise<T>): Promise<T> {
  if (redis && redisReady()) {
    try {
      const v = await redis.get(key);
      if (v) return JSON.parse(v) as T;
    } catch {}
  }
  const value = await load();
  if (redis && redisReady()) redis.set(key, JSON.stringify(value), "EX", ttlSec).catch(() => {});
  return value;
}
