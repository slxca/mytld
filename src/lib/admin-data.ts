import "server-only";
import { and, count, desc, eq, gt, gte, isNotNull, isNull, sql } from "drizzle-orm";
import { adminLog, apiKeys, apiRequests, db, favorites, oauthClients, oauthGrants, users } from "@/db";

const DAY_MS = 86_400_000;

export type Point = { date: string; value: number };

function startOfUtcDay(offsetDays = 0) {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - offsetDays * DAY_MS);
}

function lastDays(n: number): string[] {
  const first = startOfUtcDay(n - 1).getTime();
  return Array.from({ length: n }, (_, i) => new Date(first + i * DAY_MS).toISOString().slice(0, 10));
}

function fill(days: string[], rows: { date: string; value: number }[]): Point[] {
  const map = new Map(rows.map((r) => [r.date, r.value]));
  return days.map((date) => ({ date, value: map.get(date) ?? 0 }));
}

const dayOf = sql<string>`to_char(date_trunc('day', ${apiRequests.createdAt}), 'YYYY-MM-DD')`;
const sumCost = sql<number>`coalesce(sum(${apiRequests.cost}), 0)::int`;
const countAll = sql<number>`count(*)::int`;

/* ───────── platform-wide API stats (aggregates only) ───────── */

export async function getApiStats(days = 30) {
  const since = startOfUtcDay(days - 1);
  const today = startOfUtcDay(0);
  const week = startOfUtcDay(6);
  const range = lastDays(days);

  const [[totals], daily, statuses, filters, [keyTotals], [credits], top] = await Promise.all([
    db
      .select({
        tokens: sumCost,
        requests: countAll,
        tokensToday: sql<number>`coalesce(sum(${apiRequests.cost}) filter (where ${apiRequests.createdAt} >= ${today.toISOString()}), 0)::int`,
        tokens7: sql<number>`coalesce(sum(${apiRequests.cost}) filter (where ${apiRequests.createdAt} >= ${week.toISOString()}), 0)::int`,
        activeUsers: sql<number>`count(distinct ${apiRequests.userId})::int`,
        tlds: sql<number>`coalesce(sum(${apiRequests.tlds}) filter (where ${apiRequests.status} = 200), 0)::int`,
        ok: sql<number>`count(*) filter (where ${apiRequests.status} = 200)::int`,
        mcpRequests: sql<number>`count(*) filter (where ${apiRequests.source} = 'mcp')::int`,
        mcpTokens: sql<number>`coalesce(sum(${apiRequests.cost}) filter (where ${apiRequests.source} = 'mcp'), 0)::int`,
      })
      .from(apiRequests)
      .where(gte(apiRequests.createdAt, since)),

    db
      .select({ date: dayOf, tokens: sumCost, requests: countAll })
      .from(apiRequests)
      .where(gte(apiRequests.createdAt, since))
      .groupBy(dayOf),

    db
      .select({ status: apiRequests.status, n: countAll })
      .from(apiRequests)
      .where(gte(apiRequests.createdAt, since))
      .groupBy(apiRequests.status)
      .orderBy(desc(countAll)),

    db
      .select({ filter: apiRequests.filter, n: countAll })
      .from(apiRequests)
      .where(and(gte(apiRequests.createdAt, since), eq(apiRequests.status, 200)))
      .groupBy(apiRequests.filter)
      .orderBy(desc(countAll)),

    db.select({ keys: count(), owners: sql<number>`count(distinct ${apiKeys.userId})::int` }).from(apiKeys),

    db.select({ outstanding: sql<number>`coalesce(sum(${users.apiCredits}), 0)::bigint`.mapWith(Number), disabled: sql<number>`count(*) filter (where not ${users.apiEnabled})::int` }).from(users),

    db
      .select({ userId: apiRequests.userId, email: users.email, tokens: sumCost, requests: countAll, credits: users.apiCredits })
      .from(apiRequests)
      .innerJoin(users, eq(users.id, apiRequests.userId))
      .where(gte(apiRequests.createdAt, since))
      .groupBy(apiRequests.userId, users.email, users.apiCredits)
      .orderBy(desc(sumCost))
      .limit(10),
  ]);

  return {
    days,
    tokens: totals?.tokens ?? 0,
    tokensToday: totals?.tokensToday ?? 0,
    tokens7: totals?.tokens7 ?? 0,
    requests: totals?.requests ?? 0,
    mcpRequests: totals?.mcpRequests ?? 0,
    mcpTokens: totals?.mcpTokens ?? 0,
    successRate: totals?.requests ? (totals.ok / totals.requests) * 100 : 100,
    avgTlds: totals?.ok ? totals.tlds / totals.ok : 0,
    activeUsers: totals?.activeUsers ?? 0,
    keys: keyTotals?.keys ?? 0,
    keyOwners: keyTotals?.owners ?? 0,
    outstanding: credits?.outstanding ?? 0,
    apiDisabledUsers: credits?.disabled ?? 0,
    tokensDaily: fill(range, daily.map((d) => ({ date: d.date, value: d.tokens }))),
    requestsDaily: fill(range, daily.map((d) => ({ date: d.date, value: d.requests }))),
    statuses,
    filters,
    top,
  };
}

/* ───────── one user (admin user page) ───────── */

export async function getUserDetail(userId: string) {
  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      role: users.role,
      createdAt: users.createdAt,
      lastSeenAt: users.lastSeenAt,
      bannedAt: users.bannedAt,
      banReason: users.banReason,
      apiCredits: users.apiCredits,
      apiEnabled: users.apiEnabled,
      apiRateLimit: users.apiRateLimit,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user) {
    return null;
  }

  const since = startOfUtcDay(29);
  const range = lastDays(30);

  // Data minimization: the admin view shows counts and aggregates only,
  // never which names a user searched for.
  const [favRows, keys, daily, statuses, [totals], log] = await Promise.all([
    db.select({ kind: favorites.kind, n: count() }).from(favorites).where(eq(favorites.userId, userId)).groupBy(favorites.kind),
    db
      .select({ id: apiKeys.id, name: apiKeys.name, prefix: apiKeys.prefix, createdAt: apiKeys.createdAt, lastUsedAt: apiKeys.lastUsedAt })
      .from(apiKeys)
      .where(eq(apiKeys.userId, userId))
      .orderBy(desc(apiKeys.createdAt)),
    db
      .select({ date: dayOf, tokens: sumCost })
      .from(apiRequests)
      .where(and(eq(apiRequests.userId, userId), gte(apiRequests.createdAt, since)))
      .groupBy(dayOf),
    db
      .select({ status: apiRequests.status, n: countAll })
      .from(apiRequests)
      .where(and(eq(apiRequests.userId, userId), gte(apiRequests.createdAt, since)))
      .groupBy(apiRequests.status)
      .orderBy(desc(countAll)),
    db
      .select({ tokens: sumCost, requests: countAll, last: sql<string | null>`max(${apiRequests.createdAt})::text` })
      .from(apiRequests)
      .where(and(eq(apiRequests.userId, userId), gte(apiRequests.createdAt, since))),
    db
      .select({ id: adminLog.id, action: adminLog.action, detail: adminLog.detail, actorEmail: adminLog.actorEmail, createdAt: adminLog.createdAt })
      .from(adminLog)
      .where(eq(adminLog.targetId, userId))
      .orderBy(desc(adminLog.createdAt))
      .limit(20),
  ]);

  return {
    user,
    favorites: {
      domains: favRows.find((r) => r.kind === "domain")?.n ?? 0,
      tlds: favRows.find((r) => r.kind === "tld")?.n ?? 0,
    },
    keys,
    tokensDaily: fill(range, daily.map((d) => ({ date: d.date, value: d.tokens }))),
    statuses,
    tokens30: totals?.tokens ?? 0,
    requests30: totals?.requests ?? 0,
    log,
  };
}

/* ───────── audit log ───────── */

export async function getAuditLog({ action, limit = 100 }: { action?: string; limit?: number } = {}) {
  return db
    .select()
    .from(adminLog)
    .where(action ? sql`${adminLog.action} like ${`${action}%`}` : undefined)
    .orderBy(desc(adminLog.createdAt))
    .limit(limit);
}

export async function getDataInventory() {
  const [[u], [f], [k], [r], [a], [oldest]] = await Promise.all([
    db.select({ n: count() }).from(users),
    db.select({ n: count() }).from(favorites),
    db.select({ n: count() }).from(apiKeys),
    db.select({ n: count() }).from(apiRequests),
    db.select({ n: count() }).from(adminLog),
    db.select({ at: sql<string | null>`min(${apiRequests.createdAt})::text` }).from(apiRequests).where(isNotNull(apiRequests.createdAt)),
  ]);

  return {
    users: u?.n ?? 0,
    favorites: f?.n ?? 0,
    apiKeys: k?.n ?? 0,
    apiRequests: r?.n ?? 0,
    auditEntries: a?.n ?? 0,
    oldestApiRequest: oldest?.at ?? null,
  };
}

/* ───────── OAuth (connected MCP apps) ───────── */

/** Active connections and the most connected apps. Aggregates only, no per-user data. */
export async function getOAuthStats() {
  const active = and(isNull(oauthGrants.revokedAt), gt(oauthGrants.expiresAt, new Date()));

  const [[totals], apps] = await Promise.all([
    db
      .select({ grants: count(), users: sql<number>`count(distinct ${oauthGrants.userId})::int` })
      .from(oauthGrants)
      .where(active),

    db
      .select({ name: oauthClients.name, n: count() })
      .from(oauthGrants)
      .innerJoin(oauthClients, eq(oauthClients.id, oauthGrants.clientId))
      .where(active)
      .groupBy(oauthClients.name)
      .orderBy(desc(count()))
      .limit(8),
  ]);

  return { grants: totals?.grants ?? 0, users: totals?.users ?? 0, apps: apps.map((a) => [a.name, a.n] as [string, number]) };
}

/** A user's connected apps (admin detail view). */
export async function getUserGrants(userId: string) {
  return db
    .select({ id: oauthGrants.id, name: oauthClients.name, createdAt: oauthGrants.createdAt, lastUsedAt: oauthGrants.lastUsedAt })
    .from(oauthGrants)
    .innerJoin(oauthClients, eq(oauthClients.id, oauthGrants.clientId))
    .where(and(eq(oauthGrants.userId, userId), isNull(oauthGrants.revokedAt), gt(oauthGrants.expiresAt, new Date())))
    .orderBy(desc(oauthGrants.createdAt));
}
