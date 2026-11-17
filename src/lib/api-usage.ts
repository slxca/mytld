import "server-only";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { apiKeys, apiRequests, db, users } from "@/db";

export const DAYS = 14;

export type UsageSnapshot = {
  credits: number;
  used30d: number;
  requests30d: number;
  usedToday: number;
  daily: { day: string; tokens: number; requests: number }[];
  recent: { id: string; at: string; source: string; filter: string; name: string | null; tlds: number; cost: number; status: number; key: string | null }[];
  keys: { id: string; name: string; prefix: string; createdAt: string; lastUsedAt: string | null }[];
};

/** Everything the API dashboard shows. All dates are ISO strings (safe to send to the client). */
export async function getUsage(userId: string): Promise<UsageSnapshot> {
  const now = new Date();
  const startToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const since30 = new Date(startToday.getTime() - 29 * 86_400_000);
  const sinceDaily = new Date(startToday.getTime() - (DAYS - 1) * 86_400_000);

  const dayExpr = sql<string>`to_char(date_trunc('day', ${apiRequests.createdAt}), 'YYYY-MM-DD')`;

  const [[user], [totals], [today], dailyRows, recent, keys] = await Promise.all([
    db.select({ credits: users.apiCredits }).from(users).where(eq(users.id, userId)).limit(1),

    db
      .select({
        tokens: sql<number>`coalesce(sum(${apiRequests.cost}), 0)::int`,
        requests: sql<number>`count(*)::int`,
      })
      .from(apiRequests)
      .where(and(eq(apiRequests.userId, userId), gte(apiRequests.createdAt, since30))),

    db
      .select({ tokens: sql<number>`coalesce(sum(${apiRequests.cost}), 0)::int` })
      .from(apiRequests)
      .where(and(eq(apiRequests.userId, userId), gte(apiRequests.createdAt, startToday))),

    db
      .select({
        day: dayExpr,
        tokens: sql<number>`coalesce(sum(${apiRequests.cost}), 0)::int`,
        requests: sql<number>`count(*)::int`,
      })
      .from(apiRequests)
      .where(and(eq(apiRequests.userId, userId), gte(apiRequests.createdAt, sinceDaily)))
      .groupBy(dayExpr),

    db
      .select({
        id: apiRequests.id,
        at: apiRequests.createdAt,
        source: apiRequests.source,
        filter: apiRequests.filter,
        name: apiRequests.name,
        tlds: apiRequests.tlds,
        cost: apiRequests.cost,
        status: apiRequests.status,
        key: apiKeys.name,
      })
      .from(apiRequests)
      .leftJoin(apiKeys, eq(apiKeys.id, apiRequests.keyId))
      .where(eq(apiRequests.userId, userId))
      .orderBy(desc(apiRequests.createdAt))
      .limit(20),

    db
      .select({ id: apiKeys.id, name: apiKeys.name, prefix: apiKeys.prefix, createdAt: apiKeys.createdAt, lastUsedAt: apiKeys.lastUsedAt })
      .from(apiKeys)
      .where(eq(apiKeys.userId, userId))
      .orderBy(desc(apiKeys.createdAt)),
  ]);

  const byDay = new Map(dailyRows.map((r) => [r.day, r]));
  const daily = Array.from({ length: DAYS }, (_, i) => {
    const day = new Date(sinceDaily.getTime() + i * 86_400_000).toISOString().slice(0, 10);
    const row = byDay.get(day);
    return { day, tokens: row?.tokens ?? 0, requests: row?.requests ?? 0 };
  });

  return {
    credits: user?.credits ?? 0,
    used30d: totals?.tokens ?? 0,
    requests30d: totals?.requests ?? 0,
    usedToday: today?.tokens ?? 0,
    daily,
    recent: recent.map((r) => ({ ...r, at: r.at.toISOString() })),
    keys: keys.map((k) => ({ ...k, createdAt: k.createdAt.toISOString(), lastUsedAt: k.lastUsedAt?.toISOString() ?? null })),
  };
}
