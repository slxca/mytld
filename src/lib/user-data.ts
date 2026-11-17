import "server-only";
import { eq } from "drizzle-orm";
import { accounts, adminLog, apiKeys, apiRequests, appSettings, db, favorites, oauthClients, oauthGrants, sessions, users, verificationTokens } from "@/db";
import { invalidateUserState } from "@/auth";

/** Everything we store about a user (Art. 15 / 20 GDPR). OAuth tokens are left out: they are credentials, not profile data. */
export async function collectUserData(userId: string) {
  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      image: users.image,
      emailVerified: users.emailVerified,
      role: users.role,
      bannedAt: users.bannedAt,
      banReason: users.banReason,
      createdAt: users.createdAt,
      lastSeenAt: users.lastSeenAt,
      apiCredits: users.apiCredits,
      apiEnabled: users.apiEnabled,
      apiRateLimit: users.apiRateLimit,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!user) return null;

  const [linked, favs, keys, requests, activeSessions, aboutMe, myAdminActions, mySettings, apps] = await Promise.all([
    db.select({ provider: accounts.provider, providerAccountId: accounts.providerAccountId, type: accounts.type, scope: accounts.scope }).from(accounts).where(eq(accounts.userId, userId)),
    db.select({ kind: favorites.kind, value: favorites.value, createdAt: favorites.createdAt }).from(favorites).where(eq(favorites.userId, userId)).orderBy(favorites.createdAt),
    db.select({ id: apiKeys.id, name: apiKeys.name, prefix: apiKeys.prefix, createdAt: apiKeys.createdAt, lastUsedAt: apiKeys.lastUsedAt }).from(apiKeys).where(eq(apiKeys.userId, userId)).orderBy(apiKeys.createdAt),
    db
      .select({ at: apiRequests.createdAt, source: apiRequests.source, keyId: apiRequests.keyId, connectedAppId: apiRequests.grantId, filter: apiRequests.filter, name: apiRequests.name, tlds: apiRequests.tlds, cost: apiRequests.cost, status: apiRequests.status })
      .from(apiRequests)
      .where(eq(apiRequests.userId, userId))
      .orderBy(apiRequests.createdAt),
    db.select({ expires: sessions.expires }).from(sessions).where(eq(sessions.userId, userId)),
    // Admin actions that concern this account (role changes, bans, token grants …).
    db
      .select({ at: adminLog.createdAt, action: adminLog.action, detail: adminLog.detail })
      .from(adminLog)
      .where(eq(adminLog.targetId, userId))
      .orderBy(adminLog.createdAt),
    // Admin actions this account performed (staff only).
    db
      .select({ at: adminLog.createdAt, action: adminLog.action, targetEmail: adminLog.targetEmail, detail: adminLog.detail })
      .from(adminLog)
      .where(eq(adminLog.actorId, userId))
      .orderBy(adminLog.createdAt),
    db.select({ key: appSettings.key, updatedAt: appSettings.updatedAt }).from(appSettings).where(eq(appSettings.updatedBy, userId)),
    // Apps the user connected via OAuth (MCP), including disconnected ones.
    db
      .select({
        id: oauthGrants.id,
        app: oauthClients.name,
        appId: oauthClients.id,
        scope: oauthGrants.scope,
        connectedAt: oauthGrants.createdAt,
        lastUsedAt: oauthGrants.lastUsedAt,
        expiresAt: oauthGrants.expiresAt,
        disconnectedAt: oauthGrants.revokedAt,
      })
      .from(oauthGrants)
      .innerJoin(oauthClients, eq(oauthClients.id, oauthGrants.clientId))
      .where(eq(oauthGrants.userId, userId))
      .orderBy(oauthGrants.createdAt),
  ]);

  return {
    exportedAt: new Date().toISOString(),
    service: "my.tld",
    formatVersion: 3,
    notes: [
      "This file contains all personal data my.tld stores about your account.",
      "Search history is not stored on our servers. Search counters are anonymous daily totals without names, IPs or user ids.",
      "Stored only in your browser (not part of this export): guest favorites, theme and the 'rank my country's ending first' setting.",
      "Domain details shown in the detail panel come from public RDAP data and are cached without any link to you.",
      "OAuth access/refresh tokens are omitted from this export because they are credentials.",
      "API keys are listed by name and prefix only; the full key is never stored, only a hash.",
      "Session tokens are omitted; only their expiry dates are listed.",
      "Connected apps (MCP via 'Sign in with my.tld') are listed with their name and dates; their tokens are stored only as hashes and not exported.",
    ],
    user,
    linkedAccounts: linked,
    favorites: favs,
    apiKeys: keys,
    apiRequests: requests,
    connectedApps: apps,
    sessions: activeSessions,
    adminActionsOnYourAccount: aboutMe,
    adminActionsByYou: myAdminActions,
    appSettingsChangedByYou: mySettings,
  };
}

/** Hard delete (Art. 17 GDPR). accounts, sessions, favorites, API keys, API requests and connected apps (with their tokens) cascade via foreign keys. */
export async function deleteUserCompletely(userId: string) {
  await db.transaction(async (tx) => {
    const [u] = await tx.select({ email: users.email }).from(users).where(eq(users.id, userId)).limit(1);
    if (u?.email) await tx.delete(verificationTokens).where(eq(verificationTokens.identifier, u.email));
    // The audit trail stays, but without this person's address.
    await tx.update(adminLog).set({ actorEmail: null }).where(eq(adminLog.actorId, userId));
    await tx.update(adminLog).set({ targetEmail: null }).where(eq(adminLog.targetId, userId));
    await tx.delete(users).where(eq(users.id, userId));
  });
  invalidateUserState(userId);
}
