"use server";

import { and, count, eq } from "drizzle-orm";
import { auth } from "@/auth";
import { apiKeys, db } from "@/db";
import { generateKey, MAX_KEYS_PER_USER } from "@/lib/api-keys";
import { rateLimit } from "@/lib/ratelimit";

export type CreateKeyResult = { ok: true; key: string } | { ok: false; error: string };

async function currentUserId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}

export async function createApiKey(rawName: string): Promise<CreateKeyResult> {
  const userId = await currentUserId();

  if (!userId) {
    return { ok: false, error: "You're not signed in." };
  }

  const name = String(rawName ?? "").trim().slice(0, 40) || "Default";

  if (!(await rateLimit(`apikey:create:${userId}`, 10, 3600))) {
    return { ok: false, error: "Too many keys created. Try again later." };
  }

  const [existing] = await db.select({ n: count() }).from(apiKeys).where(eq(apiKeys.userId, userId));

  if ((existing?.n ?? 0) >= MAX_KEYS_PER_USER) {
    return { ok: false, error: `At most ${MAX_KEYS_PER_USER} keys. Revoke one first.` };
  }

  const { key, hash, prefix } = generateKey();
  await db.insert(apiKeys).values({ userId, name, hash, prefix });

  return { ok: true, key };
}

export async function revokeApiKey(id: string): Promise<{ ok: boolean }> {
  const userId = await currentUserId();

  if (!userId || typeof id !== "string") {
    return { ok: false };
  }

  // Scoped to the owner, so nobody can revoke someone else's key.
  await db.delete(apiKeys).where(and(eq(apiKeys.id, id), eq(apiKeys.userId, userId)));

  return { ok: true };
}
