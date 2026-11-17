import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gte, sql } from "drizzle-orm";
import { apiKeys, apiRequests, db, users } from "@/db";

export const KEY_PREFIX = "mytld_";
export const MAX_KEYS_PER_USER = 10;
export const CREDITS_CONTACT = "hello@mytld.dev";

export function hashKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

/** Creates a new random key. Returns the plain key (shown once) and what gets stored. */
export function generateKey() {
  const key = `${KEY_PREFIX}${randomBytes(24).toString("base64url")}`;
  return { key, hash: hashKey(key), prefix: key.slice(0, KEY_PREFIX.length + 6) };
}

/**
 * Who is calling the API: an API key owner, or (MCP only) an OAuth grant.
 * Exactly one of keyId / grantId is set.
 */
export type KeyOwner = {
  keyId: string | null;
  grantId: string | null;
  userId: string;
  banned: boolean;
  apiEnabled: boolean;
  rateLimit: number | null;
};

/** Resolves "Authorization: Bearer mytld_…" to its owner, or null. */
export async function authenticateKey(header: string | null): Promise<KeyOwner | null> {
  const match = header?.match(/^Bearer\s+(\S+)$/i);
  const key = match?.[1];

  if (!key || !key.startsWith(KEY_PREFIX) || key.length > 100) {
    return null;
  }

  const [row] = await db
    .select({ keyId: apiKeys.id, userId: apiKeys.userId, bannedAt: users.bannedAt, apiEnabled: users.apiEnabled, rateLimit: users.apiRateLimit })
    .from(apiKeys)
    .innerJoin(users, eq(users.id, apiKeys.userId))
    .where(eq(apiKeys.hash, hashKey(key)))
    .limit(1);

  if (!row) {
    return null;
  }

  return { keyId: row.keyId, grantId: null, userId: row.userId, banned: row.bannedAt !== null, apiEnabled: row.apiEnabled, rateLimit: row.rateLimit };
}

/**
 * Atomically takes `cost` tokens. Returns the new balance, or null when the balance is too low
 * (nothing is taken in that case).
 */
export async function chargeCredits(userId: string, cost: number): Promise<number | null> {
  const [row] = await db
    .update(users)
    .set({ apiCredits: sql`${users.apiCredits} - ${cost}` })
    .where(and(eq(users.id, userId), gte(users.apiCredits, cost)))
    .returning({ remaining: users.apiCredits });

  return row ? row.remaining : null;
}

/** Gives tokens back, e.g. for lookups that ended without a registry answer. */
export async function refundCredits(userId: string, amount: number): Promise<number | null> {
  if (amount <= 0) {
    return null;
  }

  const [row] = await db
    .update(users)
    .set({ apiCredits: sql`${users.apiCredits} + ${amount}` })
    .where(eq(users.id, userId))
    .returning({ remaining: users.apiCredits });

  return row?.remaining ?? null;
}

export async function getCredits(userId: string): Promise<number> {
  const [row] = await db.select({ credits: users.apiCredits }).from(users).where(eq(users.id, userId)).limit(1);
  return row?.credits ?? 0;
}

/** Which interface a request came through. */
export type RequestSource = "api" | "mcp";

export type RequestLog = {
  userId: string;
  keyId: string | null;
  grantId: string | null;
  source: RequestSource;
  filter: string;
  name: string | null;
  tlds: number;
  cost: number;
  status: number;
};

/** Records a request for the usage dashboard. Never throws. */
export function logRequest(entry: RequestLog): void {
  void Promise.all([
    db.insert(apiRequests).values(entry),
    entry.keyId ? db.update(apiKeys).set({ lastUsedAt: new Date() }).where(eq(apiKeys.id, entry.keyId)) : null,
  ]).catch((err) => console.error("[api] usage log failed", err));
}
