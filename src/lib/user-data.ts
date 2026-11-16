import "server-only";
import { eq } from "drizzle-orm";
import { accounts, db, favorites, users, verificationTokens } from "@/db";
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
      createdAt: users.createdAt,
      lastSeenAt: users.lastSeenAt,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!user) return null;

  const [linked, favs] = await Promise.all([
    db.select({ provider: accounts.provider, providerAccountId: accounts.providerAccountId, type: accounts.type, scope: accounts.scope }).from(accounts).where(eq(accounts.userId, userId)),
    db.select({ kind: favorites.kind, value: favorites.value, createdAt: favorites.createdAt }).from(favorites).where(eq(favorites.userId, userId)).orderBy(favorites.createdAt),
  ]);

  return {
    exportedAt: new Date().toISOString(),
    service: "my.tld",
    notes: [
      "This file contains all personal data my.tld stores about your account.",
      "Search history is not stored on our servers. Recent searches and guest favorites live only in your browser's local storage.",
      "OAuth access/refresh tokens are omitted from this export because they are credentials.",
    ],
    user,
    linkedAccounts: linked,
    favorites: favs,
  };
}

/** Hard delete (Art. 17 GDPR). accounts, sessions and favorites cascade via foreign keys. */
export async function deleteUserCompletely(userId: string) {
  await db.transaction(async (tx) => {
    const [u] = await tx.select({ email: users.email }).from(users).where(eq(users.id, userId)).limit(1);
    if (u?.email) await tx.delete(verificationTokens).where(eq(verificationTokens.identifier, u.email));
    await tx.delete(users).where(eq(users.id, userId));
  });
  invalidateUserState(userId);
}
