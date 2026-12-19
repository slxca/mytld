import "server-only";
import Redis from "ioredis";

const g = globalThis as unknown as { redis?: Redis | null };

/**
 * Fail-fast Redis client. If Redis is down or REDIS_URL is unset we return null /
 * commands reject immediately (no offline queue), and callers fall back to memory.
 * Lookups must never wait on the cache.
 */
function create(): Redis | null {
  const url = process.env.REDIS_URL;
  if (!url) return null;
  const client = new Redis(url, {
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    connectTimeout: 2000,
    commandTimeout: 300,
  });
  client.on("error", () => {});
  return client;
}

export const redis: Redis | null = g.redis !== undefined ? g.redis : (g.redis = create());

export function redisReady(): boolean {
  return redis?.status === "ready";
}
