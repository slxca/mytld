"use server";

import { and, count, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { invalidateUserState, requireRole } from "@/auth";
import { adminLog, db, type UserRole, userRole, users } from "@/db";
import { deleteUserCompletely } from "@/lib/user-data";

export type ActionResult = { ok: true } | { ok: false; error: string };

async function target(id: string) {
  const [u] = await db.select({ id: users.id, email: users.email, role: users.role }).from(users).where(eq(users.id, id)).limit(1);
  return u ?? null;
}

async function otherAdmins(excludeId: string) {
  const [r] = await db
    .select({ n: count() })
    .from(users)
    .where(and(eq(users.role, "admin"), ne(users.id, excludeId)));
  return r?.n ?? 0;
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
  if (t.role === "admin" && role !== "admin" && (await otherAdmins(t.id)) === 0) return { ok: false, error: "There must be at least one admin." };

  await db.update(users).set({ role }).where(eq(users.id, userId));
  invalidateUserState(userId);
  await log(actor, "role.change", t, `${t.role} → ${role}`);
  revalidatePath("/admin/users");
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
  await log(actor, "user.ban", t, r ?? undefined);
  revalidatePath("/admin/users");
  return { ok: true };
}

export async function unbanUser(userId: string): Promise<ActionResult> {
  const actor = await requireRole("admin");
  const t = await target(userId);
  if (!t) return { ok: false, error: "User not found." };
  await db.update(users).set({ bannedAt: null, banReason: null }).where(eq(users.id, userId));
  invalidateUserState(userId);
  await log(actor, "user.unban", t);
  revalidatePath("/admin/users");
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
  revalidatePath("/admin/users");
  return { ok: true };
}
