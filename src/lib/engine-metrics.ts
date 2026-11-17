import "server-only";
import type { DomainResult } from "@/lib/domain";
import { redis, redisReady } from "@/lib/redis";

/**
 * Anonymous engine metrics: per day, how many answers came from which source
 * and how long they took. Only counters, never domains or users.
 *
 *   stats:src:<date>  hash  { cache, dns, rdap, whois, unverified, ms:cache, ms:dns, … }
 */

export const SOURCES = ["cache", "dns", "rdap", "whois", "unverified"] as const;
export type MetricSource = (typeof SOURCES)[number];

const TTL = 40 * 86400;

const day = (d = new Date()) => d.toISOString().slice(0, 10);

function bucket(r: DomainResult): MetricSource {
  if (!r.verified) return "unverified";
  return r.source as MetricSource;
}

/** Collects one request's results in memory and writes them with a single round trip. */
export function metricsRecorder() {
  const started = performance.now();
  const counts = new Map<string, number>();

  return {
    record(r: DomainResult) {
      const b = bucket(r);
      counts.set(b, (counts.get(b) ?? 0) + 1);
      counts.set(`ms:${b}`, (counts.get(`ms:${b}`) ?? 0) + Math.round(performance.now() - started));
    },

    flush() {
      if (!redis || !redisReady() || counts.size === 0) return;
      const key = `stats:src:${day()}`;
      const tx = redis.multi();
      for (const [field, n] of counts) tx.hincrby(key, field, n);
      tx.expire(key, TTL).exec().catch(() => {});
    },
  };
}

export type SourceDay = { date: string } & Record<MetricSource, number>;

export interface EngineMetrics {
  days: SourceDay[];
  totals: Record<MetricSource, number>;
  /** Mean time from request start to answer, per source (ms). */
  avgMs: Record<MetricSource, number | null>;
}

export async function getEngineMetrics(n = 14): Promise<EngineMetrics> {
  const dates = Array.from({ length: n }, (_, i) => day(new Date(Date.now() - (n - 1 - i) * 86400_000)));
  const zero = () => Object.fromEntries(SOURCES.map((s) => [s, 0])) as Record<MetricSource, number>;

  let rows: Record<string, string>[] = dates.map(() => ({}));

  if (redis && redisReady()) {
    try {
      const tx = redis.multi();
      for (const d of dates) tx.hgetall(`stats:src:${d}`);
      const res = (await tx.exec()) ?? [];
      rows = res.map(([, v]) => (v as Record<string, string>) ?? {});
    } catch {
      // keep zeros
    }
  }

  const totals = zero();
  const ms = zero();

  const days = dates.map((date, i) => {
    const row = rows[i] ?? {};
    const point = { date, ...zero() } as SourceDay;
    for (const s of SOURCES) {
      point[s] = Number(row[s] ?? 0);
      totals[s] += point[s];
      ms[s] += Number(row[`ms:${s}`] ?? 0);
    }
    return point;
  });

  const avgMs = Object.fromEntries(SOURCES.map((s) => [s, totals[s] ? Math.round(ms[s] / totals[s]) : null])) as Record<MetricSource, number | null>;

  return { days, totals, avgMs };
}
