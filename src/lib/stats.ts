import "server-only";
import { count, desc, eq, gte, sql } from "drizzle-orm";
import { db, favorites, users } from "@/db";
import { redis, redisReady } from "@/lib/redis";

const day = (d = new Date()) => d.toISOString().slice(0, 10);

/**
 * Anonymous daily counters: number of check requests and domains checked.
 * No names, no IPs, no user ids — just two integers per day.
 */
export function trackUsage(domains: number) {
  if (!redis || !redisReady()) return;
  const d = day();
  redis
    .multi()
    .incr(`stats:req:${d}`)
    .incrby(`stats:dom:${d}`, domains)
    .expire(`stats:req:${d}`, 40 * 86400)
    .expire(`stats:dom:${d}`, 40 * 86400)
    .exec()
    .catch(() => {});
}

export type DailyPoint = { date: string; value: number };

function lastDays(n: number) {
  return Array.from({ length: n }, (_, i) => day(new Date(Date.now() - (n - 1 - i) * 86400_000)));
}

async function usageSeries(n: number): Promise<{ requests: DailyPoint[]; domains: DailyPoint[] }> {
  const days = lastDays(n);
  if (!redis || !redisReady()) return { requests: days.map((date) => ({ date, value: 0 })), domains: days.map((date) => ({ date, value: 0 })) };
  try {
    const [req, dom] = await Promise.all([redis.mget(days.map((d) => `stats:req:${d}`)), redis.mget(days.map((d) => `stats:dom:${d}`))]);
    return {
      requests: days.map((date, i) => ({ date, value: Number(req[i] ?? 0) })),
      domains: days.map((date, i) => ({ date, value: Number(dom[i] ?? 0) })),
    };
  } catch {
    return { requests: [], domains: [] };
  }
}

export async function coolingRegistries(): Promise<{ host: string; ttl: number }[]> {
  if (!redis || !redisReady()) return [];
  try {
    const keys = await redis.keys("rdap:cool:*");
    const ttls = await Promise.all(keys.map((k) => redis!.ttl(k)));
    return keys.map((k, i) => ({ host: k.slice("rdap:cool:".length), ttl: ttls[i] })).filter((r) => r.ttl > 0);
  } catch {
    return [];
  }
}

export async function getStats() {
  const now = Date.now();
  const d7 = new Date(now - 7 * 86400_000);
  const d30 = new Date(now - 30 * 86400_000);
  const d14 = new Date(now - 13 * 86400_000);
  d14.setUTCHours(0, 0, 0, 0);

  const [[totals], roles, signupRows, [favTotals], topPinned, topSavedTlds, usage, cooling] = await Promise.all([
    db
      .select({
        total: count(),
        new7: sql<number>`count(*) filter (where ${users.createdAt} >= ${d7.toISOString()})`.mapWith(Number),
        new30: sql<number>`count(*) filter (where ${users.createdAt} >= ${d30.toISOString()})`.mapWith(Number),
        active7: sql<number>`count(*) filter (where ${users.lastSeenAt} >= ${d7.toISOString()})`.mapWith(Number),
        banned: sql<number>`count(*) filter (where ${users.bannedAt} is not null)`.mapWith(Number),
      })
      .from(users),
    db.select({ role: users.role, n: count() }).from(users).groupBy(users.role),
    db
      .select({ date: sql<string>`to_char(date_trunc('day', ${users.createdAt}), 'YYYY-MM-DD')`, n: count() })
      .from(users)
      .where(gte(users.createdAt, d14))
      .groupBy(sql`1`),
    db
      .select({
        total: count(),
        domains: sql<number>`count(*) filter (where ${favorites.kind} = 'domain')`.mapWith(Number),
        tlds: sql<number>`count(*) filter (where ${favorites.kind} = 'tld')`.mapWith(Number),
        users: sql<number>`count(distinct ${favorites.userId})`.mapWith(Number),
      })
      .from(favorites),
    db.select({ tld: favorites.value, n: count() }).from(favorites).where(eq(favorites.kind, "tld")).groupBy(favorites.value).orderBy(desc(count())).limit(10),
    db
      .select({ tld: sql<string>`split_part(${favorites.value}, '.', 2)`, n: count() })
      .from(favorites)
      .where(eq(favorites.kind, "domain"))
      .groupBy(sql`1`)
      .orderBy(desc(count()))
      .limit(10),
    usageSeries(14),
    coolingRegistries(),
  ]);

  const signupMap = new Map(signupRows.map((r) => [r.date, r.n]));
  return {
    users: { ...totals, byRole: Object.fromEntries(roles.map((r) => [r.role, r.n])) as Record<string, number> },
    signups: lastDays(14).map((date) => ({ date, value: signupMap.get(date) ?? 0 })),
    favorites: favTotals,
    topPinned,
    topSavedTlds,
    usage,
    cooling,
  };
}

