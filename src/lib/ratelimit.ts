import "server-only";
import { redis, redisReady } from "@/lib/redis";

const mem = new Map<string, { n: number; reset: number }>();

/** Fixed-window limiter: Redis INCR when available, in-process map otherwise. */
export async function rateLimit(key: string, limit: number, windowSec: number): Promise<boolean> {
  const bucket = Math.floor(Date.now() / 1000 / windowSec);
  const k = `rl:${key}:${bucket}`;
  if (redis && redisReady()) {
    try {
      const [[, n]] = (await redis.multi().incr(k).expire(k, windowSec).exec()) as [[null, number]];
      return n <= limit;
    } catch {}
  }
  const now = Date.now();
  const e = mem.get(k);
  if (!e || e.reset < now) {
    if (mem.size > 10_000) {
      // drop expired windows only; clearing everything would reset every active limit
      for (const [key, entry] of mem) if (entry.reset < now) mem.delete(key);
    }
    mem.set(k, { n: 1, reset: now + windowSec * 1000 });
    return true;
  }
  return ++e.n <= limit;
}
