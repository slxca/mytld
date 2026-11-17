import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNull, lt, notExists, sql } from "drizzle-orm";
import { db, oauthClients, oauthCodes, oauthGrants, oauthTokens } from "@/db";
import { PREFIX, RESOURCE, TTL } from "./config";
import { OAuthError } from "./errors";
import { verifyPkce } from "./pkce";

/**
 * Grants, authorization codes and tokens.
 *
 *   consent      → upsertGrant()      one grant per (user, client)
 *   authorize    → issueCode()        60 s, single use
 *   token        → exchangeCode()     access (1 h) + refresh (30 d)
 *   refresh      → refreshTokens()    rotation; reusing a refresh token revokes the grant
 *   /mcp         → verifyAccessToken()
 *
 * Only SHA-256 hashes of codes and tokens are stored.
 */

export interface TokenResponse {
  access_token: string;
  token_type: "Bearer";
  expires_in: number;
  refresh_token: string;
  scope: string;
}

export interface AccessTokenOwner {
  grantId: string;
  userId: string;
  clientId: string;
  clientName: string;
  scope: string;
}

const hash = (value: string) => createHash("sha256").update(value).digest("hex");

const secret = (prefix: string) => `${prefix}${randomBytes(32).toString("base64url")}`;

const inSeconds = (s: number) => new Date(Date.now() + s * 1000);

/* ── grants ── */

/** Creates or renews the user's grant for a client (re-consenting un-revokes it). */
export async function upsertGrant(userId: string, clientId: string, scope: string): Promise<string> {
  const [grant] = await db
    .insert(oauthGrants)
    .values({ userId, clientId, scope, expiresAt: inSeconds(TTL.grant) })
    .onConflictDoUpdate({
      target: [oauthGrants.userId, oauthGrants.clientId],
      set: { scope, expiresAt: inSeconds(TTL.grant), revokedAt: null },
    })
    .returning({ id: oauthGrants.id });

  return grant.id;
}

/** Revokes a grant and deletes all its tokens and codes. */
export async function revokeGrant(grantId: string): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.update(oauthGrants).set({ revokedAt: new Date() }).where(eq(oauthGrants.id, grantId));
    await tx.delete(oauthTokens).where(eq(oauthTokens.grantId, grantId));
    await tx.delete(oauthCodes).where(eq(oauthCodes.grantId, grantId));
  });

  tokenCache.clear();
}

/** Revokes every grant of a user (ban, API disabled, account deletion). */
export async function revokeAllGrants(userId: string): Promise<void> {
  const grants = await db.select({ id: oauthGrants.id }).from(oauthGrants).where(eq(oauthGrants.userId, userId));

  for (const g of grants) {
    await revokeGrant(g.id);
  }
}

/* ── authorization codes ── */

export async function issueCode(input: { grantId: string; redirectUri: string; codeChallenge: string; resource: string }): Promise<string> {
  const code = secret(PREFIX.code);

  await db.insert(oauthCodes).values({ hash: hash(code), ...input, expiresAt: inSeconds(TTL.code) });

  return code;
}

/**
 * authorization_code grant. The code is deleted in the same statement that reads
 * it, so it can be redeemed at most once.
 */
export async function exchangeCode(input: { code: string; clientId: string; redirectUri: string; codeVerifier: string; resource: string | null }): Promise<TokenResponse> {
  const [row] = await db.delete(oauthCodes).where(eq(oauthCodes.hash, hash(input.code))).returning();

  if (!row || row.expiresAt < new Date()) {
    throw new OAuthError("invalid_grant", "Authorization code is invalid or expired.");
  }

  const grant = await activeGrant(row.grantId);

  if (!grant || grant.clientId !== input.clientId) {
    throw new OAuthError("invalid_grant", "Authorization code was not issued to this client.");
  }

  if (row.redirectUri !== input.redirectUri) {
    throw new OAuthError("invalid_grant", "redirect_uri does not match the authorization request.");
  }

  if (!verifyPkce(input.codeVerifier, row.codeChallenge)) {
    throw new OAuthError("invalid_grant", "PKCE verification failed.");
  }

  // RFC 8707: if the client names a resource here, it must be the one it was granted.
  if (input.resource !== null && input.resource !== row.resource) {
    throw new OAuthError("invalid_target", `The only resource is ${RESOURCE}.`);
  }

  return issueTokens(grant.id, grant.scope);
}

/* ── tokens ── */

async function issueTokens(grantId: string, scope: string): Promise<TokenResponse> {
  const access = secret(PREFIX.access);
  const refresh = secret(PREFIX.refresh);

  await db.insert(oauthTokens).values([
    { grantId, kind: "access", hash: hash(access), expiresAt: inSeconds(TTL.access) },
    { grantId, kind: "refresh", hash: hash(refresh), expiresAt: inSeconds(TTL.refresh) },
  ]);

  return { access_token: access, token_type: "Bearer", expires_in: TTL.access, refresh_token: refresh, scope };
}

/**
 * refresh_token grant with rotation (OAuth 2.1 §4.3.1 for public clients).
 * A refresh token that was already used means it leaked: the whole grant is revoked.
 */
export async function refreshTokens(input: { refreshToken: string; clientId: string; resource: string | null }): Promise<TokenResponse> {
  if (input.resource !== null && input.resource !== RESOURCE) {
    throw new OAuthError("invalid_target", `The only resource is ${RESOURCE}.`);
  }

  const tokenHash = hash(input.refreshToken);

  const [token] = await db
    .select()
    .from(oauthTokens)
    .where(and(eq(oauthTokens.hash, tokenHash), eq(oauthTokens.kind, "refresh")))
    .limit(1);

  const invalid = () => new OAuthError("invalid_grant", "Refresh token is invalid, expired or already used.");

  if (!token) {
    throw invalid();
  }

  // A token that was already used leaked: end the whole grant. Only for the client it was issued to.
  if (token.usedAt) {
    const reused = await activeGrant(token.grantId);

    if (reused?.clientId === input.clientId) {
      await revokeGrant(token.grantId);
    }

    throw invalid();
  }

  // Checked before the token is consumed, so a wrong client can't burn someone else's token.
  const grant = await activeGrant(token.grantId);

  if (!grant || grant.clientId !== input.clientId || token.expiresAt < new Date()) {
    throw invalid();
  }

  // Mark as used atomically; only the first of two concurrent requests gets a row back.
  const [claimed] = await db
    .update(oauthTokens)
    .set({ usedAt: new Date() })
    .where(and(eq(oauthTokens.id, token.id), isNull(oauthTokens.usedAt)))
    .returning({ id: oauthTokens.id });

  if (!claimed) {
    await revokeGrant(grant.id);

    throw invalid();
  }

  // Drop this grant's expired tokens while we're here.
  await db.delete(oauthTokens).where(and(eq(oauthTokens.grantId, grant.id), lt(oauthTokens.expiresAt, new Date())));

  return issueTokens(grant.id, grant.scope);
}

/** RFC 7009. Revoking either token of a grant revokes the whole grant. Never throws. */
export async function revokeToken(token: string): Promise<void> {
  const [row] = await db.select({ grantId: oauthTokens.grantId }).from(oauthTokens).where(eq(oauthTokens.hash, hash(token))).limit(1);

  if (row) {
    await revokeGrant(row.grantId);
  }
}

async function activeGrant(grantId: string) {
  const [grant] = await db
    .select()
    .from(oauthGrants)
    .where(and(eq(oauthGrants.id, grantId), isNull(oauthGrants.revokedAt), gt(oauthGrants.expiresAt, new Date())))
    .limit(1);

  return grant ?? null;
}

/* ── resource server ── */

/** Short, because revocation only clears the cache of the process that handled it. */
const CACHE_MS = 5_000;

const tokenCache = new Map<string, { owner: AccessTokenOwner | null; at: number }>();

/**
 * Resolves an access token to its grant, or null. Cached for 30 s per process, so
 * MCP calls don't hit the database every time; revocation clears the cache.
 */
export async function verifyAccessToken(token: string): Promise<AccessTokenOwner | null> {
  if (!token.startsWith(PREFIX.access)) {
    return null;
  }

  const key = hash(token);
  const cached = tokenCache.get(key);

  if (cached && Date.now() - cached.at < CACHE_MS) {
    return cached.owner;
  }

  const [row] = await db
    .select({
      grantId: oauthGrants.id,
      userId: oauthGrants.userId,
      clientId: oauthGrants.clientId,
      clientName: oauthClients.name,
      scope: oauthGrants.scope,
      expiresAt: oauthTokens.expiresAt,
    })
    .from(oauthTokens)
    .innerJoin(oauthGrants, eq(oauthGrants.id, oauthTokens.grantId))
    .innerJoin(oauthClients, eq(oauthClients.id, oauthGrants.clientId))
    .where(and(eq(oauthTokens.hash, key), eq(oauthTokens.kind, "access"), isNull(oauthGrants.revokedAt)))
    .limit(1);

  const owner = row && row.expiresAt > new Date() ? { grantId: row.grantId, userId: row.userId, clientId: row.clientId, clientName: row.clientName, scope: row.scope } : null;

  if (tokenCache.size > 10_000) tokenCache.clear();

  // Never cache past the token's own expiry.
  tokenCache.set(key, { owner, at: owner ? Math.min(Date.now(), row.expiresAt.getTime() - CACHE_MS) : Date.now() });

  if (owner) {
    void db
      .update(oauthGrants)
      .set({ lastUsedAt: sql`now()` })
      .where(eq(oauthGrants.id, owner.grantId))
      .catch(() => {});
  }

  return owner;
}

/** Removes expired codes and tokens. Call from the retention job. */
export async function purgeExpired(): Promise<void> {
  const now = new Date();

  await db.delete(oauthCodes).where(lt(oauthCodes.expiresAt, now));
  await db.delete(oauthTokens).where(lt(oauthTokens.expiresAt, now));

  // Self-registered clients nobody ever consented to.
  await db.delete(oauthClients).where(
    and(
      eq(oauthClients.kind, "dcr"),
      lt(oauthClients.createdAt, new Date(now.getTime() - 86_400_000)),
      notExists(db.select({ one: sql`1` }).from(oauthGrants).where(eq(oauthGrants.clientId, oauthClients.id))),
    ),
  );
}
