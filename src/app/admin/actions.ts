"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { invalidateUserState, requireRole } from "@/auth";
import { adminLog, apiKeys, db, oauthClients, oauthGrants, type UserRole, userRole, users } from "@/db";
import { revokeAllGrants, revokeGrant } from "@/lib/oauth/tokens";
import { purgeExpired } from "@/lib/retention";
import { type Settings, SettingsSchema, saveSettings } from "@/lib/settings";
import { deleteUserCompletely } from "@/lib/user-data";

export type ActionResult = { ok: true } | { ok: false; error: string };

function revalidateUser(userId: string) {
  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${userId}`);
}

async function target(id: string) {
  const [u] = await db.select({ id: users.id, email: users.email, role: users.role }).from(users).where(eq(users.id, id)).limit(1);
  return u ?? null;
}

async function log(actor: { id: string; email: string | null }, action: string, t: { id: string; email: string | null }, detail?: string) {
  await db.insert(adminLog).values({ actorId: actor.id, actorEmail: actor.email, action, targetId: t.id, targetEmail: t.email, detail: detail ?? null });
}

export async function setRole(userId: string, role: UserRole): Promise<ActionResult> {
  const actor = await requireRole("admin");
  if (!userRole.enumValues.includes(role)) return { ok: false, error: "Invalid role." };
  if (userId === actor.id) return { ok: false, error: "You can't change your own role." };
  const t = await target(userId);
  if (!t) return { ok: false, error: "User not found." };

  // Demoting an admin locks all admin rows, so two admins can't demote each other at once.
  const demotes = t.role === "admin" && role !== "admin";
  const done = await db.transaction(async (tx) => {
    if (demotes) {
      const admins = await tx.select({ id: users.id }).from(users).where(eq(users.role, "admin")).for("update");
      if (admins.every((a) => a.id === t.id)) return false;
    }

    await tx.update(users).set({ role }).where(eq(users.id, userId));
    return true;
  });

  if (!done) return { ok: false, error: "There must be at least one admin." };
  invalidateUserState(userId);
  await log(actor, "role.change", t, `${t.role} → ${role}`);
  revalidateUser(userId);
  return { ok: true };
}

export async function banUser(userId: string, reason: string): Promise<ActionResult> {
  const actor = await requireRole("admin");
  if (userId === actor.id) return { ok: false, error: "You can't ban yourself." };
  const t = await target(userId);
  if (!t) return { ok: false, error: "User not found." };
  if (t.role === "admin") return { ok: false, error: "Demote the admin before banning." };

  const r = reason.trim().slice(0, 500) || null;
  await db.update(users).set({ bannedAt: new Date(), banReason: r }).where(eq(users.id, userId));
  invalidateUserState(userId); // active sessions end within seconds
  await revokeAllGrants(userId); // and connected apps lose access immediately
  await log(actor, "user.ban", t, r ?? undefined);
  revalidateUser(userId);
  return { ok: true };
}

export async function unbanUser(userId: string): Promise<ActionResult> {
  const actor = await requireRole("admin");
  const t = await target(userId);
  if (!t) return { ok: false, error: "User not found." };
  await db.update(users).set({ bannedAt: null, banReason: null }).where(eq(users.id, userId));
  invalidateUserState(userId);
  await log(actor, "user.unban", t);
  revalidateUser(userId);
  return { ok: true };
}

export async function adminDeleteUser(userId: string): Promise<ActionResult> {
  const actor = await requireRole("admin");
  if (userId === actor.id) return { ok: false, error: "Delete your own account from the account page." };
  const t = await target(userId);
  if (!t) return { ok: false, error: "User not found." };
  if (t.role === "admin") return { ok: false, error: "Demote the admin before deleting." };

  await deleteUserCompletely(userId);
  await log(actor, "user.delete", t);
  revalidateUser(userId);
  return { ok: true };
}

const MAX_CREDITS = 100_000_000;

export async function setCredits(userId: string, credits: number): Promise<ActionResult> {
  const actor = await requireRole("admin");

  if (!Number.isInteger(credits) || credits < 0 || credits > MAX_CREDITS) {
    return { ok: false, error: `Enter a whole number between 0 and ${MAX_CREDITS}.` };
  }

  const [before] = await db.select({ id: users.id, email: users.email, credits: users.apiCredits }).from(users).where(eq(users.id, userId)).limit(1);

  if (!before) return { ok: false, error: "User not found." };

  await db.update(users).set({ apiCredits: credits }).where(eq(users.id, userId));
  await log(actor, "api.credits", before, `${before.credits} → ${credits}`);
  revalidateUser(userId);
  return { ok: true };
}

export async function addCredits(userId: string, delta: number): Promise<ActionResult> {
  const actor = await requireRole("admin");

  if (!Number.isInteger(delta) || delta === 0 || Math.abs(delta) > MAX_CREDITS) {
    return { ok: false, error: "Enter a whole number, e.g. 5000 or -1000." };
  }

  const t = await target(userId);
  if (!t) return { ok: false, error: "User not found." };

  const [row] = await db
    .update(users)
    .set({ apiCredits: sql`least(greatest(${users.apiCredits} + ${delta}, 0), ${MAX_CREDITS})` })
    .where(eq(users.id, userId))
    .returning({ credits: users.apiCredits });

  await log(actor, "api.credits", t, `${delta > 0 ? "+" : ""}${delta} → ${row?.credits ?? "?"}`);
  revalidateUser(userId);
  return { ok: true };
}

export async function setApiAccess(userId: string, enabled: boolean): Promise<ActionResult> {
  const actor = await requireRole("admin");
  const t = await target(userId);
  if (!t) return { ok: false, error: "User not found." };

  await db.update(users).set({ apiEnabled: Boolean(enabled) }).where(eq(users.id, userId));
  if (!enabled) await revokeAllGrants(userId);
  await log(actor, enabled ? "api.enable" : "api.disable", t);
  revalidateUser(userId);
  return { ok: true };
}

export async function setRateLimit(userId: string, perMinute: number | null): Promise<ActionResult> {
  const actor = await requireRole("admin");

  if (perMinute !== null && (!Number.isInteger(perMinute) || perMinute < 1 || perMinute > 10_000)) {
    return { ok: false, error: "Enter 1–10,000 requests per minute, or leave empty for the default." };
  }

  const t = await target(userId);
  if (!t) return { ok: false, error: "User not found." };

  await db.update(users).set({ apiRateLimit: perMinute }).where(eq(users.id, userId));
  await log(actor, "api.ratelimit", t, perMinute === null ? "default" : `${perMinute}/min`);
  revalidateUser(userId);
  return { ok: true };
}

/** Disconnects one of a user's OAuth apps (e.g. a compromised client). */
export async function revokeUserApp(userId: string, grantId: string): Promise<ActionResult> {
  const actor = await requireRole("admin");
  const t = await target(userId);
  if (!t) return { ok: false, error: "User not found." };

  const [grant] = await db
    .select({ id: oauthGrants.id, name: oauthClients.name })
    .from(oauthGrants)
    .innerJoin(oauthClients, eq(oauthClients.id, oauthGrants.clientId))
    .where(and(eq(oauthGrants.id, grantId), eq(oauthGrants.userId, userId)))
    .limit(1);

  if (!grant) return { ok: false, error: "App not found." };

  await revokeGrant(grant.id);
  await log(actor, "oauth.app.revoke", t, grant.name);
  revalidateUser(userId);
  return { ok: true };
}

export async function revokeUserKey(userId: string, keyId: string): Promise<ActionResult> {
  const actor = await requireRole("admin");
  const t = await target(userId);
  if (!t) return { ok: false, error: "User not found." };

  const removed = await db
    .delete(apiKeys)
    .where(and(eq(apiKeys.id, keyId), eq(apiKeys.userId, userId)))
    .returning({ name: apiKeys.name, prefix: apiKeys.prefix });

  if (!removed.length) return { ok: false, error: "Key not found." };

  await log(actor, "api.key.revoke", t, `${removed[0].name} (${removed[0].prefix}…)`);
  revalidateUser(userId);
  return { ok: true };
}

export async function revokeAllKeys(userId: string): Promise<ActionResult> {
  const actor = await requireRole("admin");
  const t = await target(userId);
  if (!t) return { ok: false, error: "User not found." };

  const removed = await db.delete(apiKeys).where(eq(apiKeys.userId, userId)).returning({ id: apiKeys.id });
  await log(actor, "api.key.revoke_all", t, `${removed.length} keys`);
  revalidateUser(userId);
  return { ok: true };
}

/* ───────── settings ───────── */

export type SettingsState = { ok?: boolean; error?: string };

export async function updateSettings(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const actor = await requireRole("admin");

  const num = (k: string) => Number(String(form.get(k) ?? "").replace(/[\s,._]/g, ""));
  const parsed = SettingsSchema.safeParse({
    apiEnabled: form.get("apiEnabled") === "on",
    signupsEnabled: form.get("signupsEnabled") === "on",
    defaultCredits: num("defaultCredits"),
    apiRateLimit: num("apiRateLimit"),
    maxTldsPerRequest: num("maxTldsPerRequest"),
    apiLogRetentionDays: num("apiLogRetentionDays"),
    auditLogRetentionDays: num("auditLogRetentionDays"),
  });

  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { error: `${String(issue?.path[0] ?? "value")}: ${issue?.message ?? "invalid"}` };
  }

  const next: Settings = parsed.data;
  await saveSettings(next, actor.id);
  await db.insert(adminLog).values({
    actorId: actor.id,
    actorEmail: actor.email,
    action: "settings.update",
    detail: Object.entries(next)
      .map(([k, v]) => `${k}=${v}`)
      .join(", "),
  });

  revalidatePath("/admin/settings");
  return { ok: true };
}

export async function purgeNow(): Promise<{ ok: true; detail: string } | { ok: false; error: string }> {
  const actor = await requireRole("admin");
  const r = await purgeExpired();
  const detail = `${r.apiRequests} API requests, ${r.auditLog} audit entries, ${r.verificationTokens} expired sign-in links`;

  await db.insert(adminLog).values({ actorId: actor.id, actorEmail: actor.email, action: "data.purge", detail });
  revalidatePath("/admin/data");
  return { ok: true, detail };
}
