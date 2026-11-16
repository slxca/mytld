"use server";

import { and, count, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { clientIp } from "@/lib/client-ip";
import { rateLimit } from "@/lib/ratelimit";
import { auth, signIn, signOut } from "@/auth";
import { db, favorites } from "@/db";
import { type FavoriteItem, normalizeFavorite } from "@/lib/favorites";

async function requireUserId(): Promise<string> {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) throw new Error("unauthorized");
  return id;
}

async function listFor(userId: string): Promise<FavoriteItem[]> {
  return db
    .select({ kind: favorites.kind, value: favorites.value })
    .from(favorites)
    .where(eq(favorites.userId, userId))
    .orderBy(favorites.createdAt);
}

export async function getFavorites(): Promise<FavoriteItem[]> {
  const session = await auth();
  return session?.user?.id ? listFor(session.user.id) : [];
}

const MAX_FAVORITES = 500;

async function favoriteCount(userId: string) {
  const [r] = await db.select({ n: count() }).from(favorites).where(eq(favorites.userId, userId));
  return r?.n ?? 0;
}

/** Returns "limit" instead of throwing: thrown messages are masked in production builds. */
export async function addFavorite(input: FavoriteItem): Promise<"ok" | "limit"> {
  const userId = await requireUserId();
  const f = normalizeFavorite(input);
  if (!f) return "ok";
  if ((await favoriteCount(userId)) >= MAX_FAVORITES) return "limit";
  await db.insert(favorites).values({ userId, ...f }).onConflictDoNothing();
  return "ok";
}

export async function removeFavorite(input: FavoriteItem): Promise<void> {
  const userId = await requireUserId();
  const f = normalizeFavorite(input);
  if (!f) return;
  await db
    .delete(favorites)
    .where(and(eq(favorites.userId, userId), eq(favorites.kind, f.kind), eq(favorites.value, f.value)));
}

/** Merge guest (localStorage) favorites into the account after login; returns the merged list. */
export async function syncFavorites(local: FavoriteItem[]): Promise<FavoriteItem[]> {
  const userId = await requireUserId();
  const room = Math.max(0, MAX_FAVORITES - (await favoriteCount(userId)));
  const items = local
    .slice(0, room)
    .map(normalizeFavorite)
    .filter((f): f is FavoriteItem => f !== null);
  if (items.length) {
    await db
      .insert(favorites)
      .values(items.map((f) => ({ userId, ...f })))
      .onConflictDoNothing();
  }
  return listFor(userId);
}

function safeRedirect(v: FormDataEntryValue | null): string {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/";
}

export async function signInWithProvider(formData: FormData) {
  const provider = String(formData.get("provider"));
  if (provider !== "github" && provider !== "google") return;
  await signIn(provider, { redirectTo: safeRedirect(formData.get("redirectTo")) });
}

export async function signInWithEmail(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!z.email().max(254).safeParse(email).success) redirect("/login?error=InvalidEmail");
  // Throttle magic links: protects strangers' inboxes from mail bombing and our Resend quota.
  const ip = clientIp(await headers());
  const ok = (await rateLimit(`mail:ip:${ip}`, 5, 600)) && (await rateLimit(`mail:to:${email}`, 3, 600));
  if (!ok) redirect("/login?error=RateLimited");
  await signIn("resend", { email, redirectTo: safeRedirect(formData.get("redirectTo")) });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}
