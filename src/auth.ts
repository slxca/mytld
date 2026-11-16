import NextAuth, { type DefaultSession, type NextAuthConfig } from "next-auth";
import { eq } from "drizzle-orm";
import type { Provider } from "next-auth/providers";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import Resend from "next-auth/providers/resend";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { magicLinkEmail } from "@/lib/emails/magic-link";
import { mailFrom } from "@/lib/mail";
import { accounts, db, sessions, type UserRole, users, verificationTokens } from "@/db";
import { getSettings } from "@/lib/settings";

/**
 * Providers are only registered when their credentials are present, so the app
 * boots (and search works) without any keys configured.
 * Auth.js picks up AUTH_GITHUB_ID / AUTH_GITHUB_SECRET, AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET
 * and AUTH_RESEND_KEY from the environment automatically.
 */
const providers: Provider[] = [];
if (process.env.AUTH_RESEND_KEY) {
  providers.push(
    Resend({
      from: mailFrom("auth"),
      async sendVerificationRequest({ identifier: email, url, provider }) {
        const { host } = new URL(url);
        const { subject, html, text } = magicLinkEmail({ url, host, email });
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: `Bearer ${provider.apiKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({ from: provider.from, to: email, subject, html, text }),
        });
        if (!res.ok) throw new Error(`Resend error ${res.status}`);
      },
    }),
  );
}
if (process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET) providers.push(GitHub);
if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) providers.push(Google);

const ADMIN_EMAILS = new Set(
  (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
);

export const enabledProviders = providers.map((p) => {
  const id = typeof p === "function" ? p().id : p.id;
  return id as "resend" | "github" | "google";
});

const config = {
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),
  providers,
  // JWT sessions: auth() is a cookie decode. Role/ban state is re-read from the DB
  // through a short in-process cache (see getUserState), so bans and role changes
  // take effect within seconds without a DB hit on every request.
  session: { strategy: "jwt", maxAge: 30 * 24 * 3600 },
  trustHost: true, // behind Coolify/Traefik; AUTH_URL must be set in production
  pages: { signIn: "/login", error: "/login", verifyRequest: "/login?verify=1" },
  callbacks: {
    async signIn({ user }) {
      const email = user.email?.toLowerCase();
      if (!email) return true;
      const [row] = await db.select({ bannedAt: users.bannedAt }).from(users).where(eq(users.email, email)).limit(1);
      if (row?.bannedAt) return "/login?error=Banned";
      // New accounts can be paused by admins; existing users always get in.
      if (!row && !(await getSettings()).signupsEnabled) return "/login?error=SignupsClosed";
      return true;
    },
    async jwt({ token, user }) {
      if (user?.id) token.uid = user.id;
      const uid = token.uid as string | undefined;
      if (!uid) return token;
      const state = await getUserState(uid);
      if (!state || state.bannedAt) return null; // deleted or banned → session ends
      token.role = state.role;
      return token;
    },
    session({ session, token }) {
      if (token.uid && session.user) {
        session.user.id = token.uid as string;
        session.user.role = (token.role as UserRole | undefined) ?? "user";
      }
      return session;
    },
  },
  events: {
    async createUser({ user }) {
      if (!user.id) return;
      const { defaultCredits } = await getSettings();
      await db.update(users).set({ apiCredits: defaultCredits }).where(eq(users.id, user.id));
    },
    async signIn({ user }) {
      if (!user.id) return;
      const promote = user.email && ADMIN_EMAILS.has(user.email.toLowerCase());
      await db
        .update(users)
        .set({ lastSeenAt: new Date(), ...(promote ? { role: "admin" as const } : {}) })
        .where(eq(users.id, user.id));
      invalidateUserState(user.id);
    },
  },
} satisfies NextAuthConfig;

export const { handlers, auth, signIn, signOut } = NextAuth(config);

/* ───────── user state cache (role + ban), 30 s ───────── */

type UserState = { role: UserRole; bannedAt: Date | null };
const g = globalThis as unknown as { userState?: Map<string, { v: UserState | null; at: number }> };
const stateCache = (g.userState ??= new Map());

async function getUserState(uid: string): Promise<UserState | null> {
  const hit = stateCache.get(uid);
  if (hit && Date.now() - hit.at < 30_000) return hit.v;
  const [row] = await db
    .select({ role: users.role, bannedAt: users.bannedAt })
    .from(users)
    .where(eq(users.id, uid))
    .limit(1);
  const v = row ?? null;
  if (stateCache.size > 10_000) stateCache.clear();
  stateCache.set(uid, { v, at: Date.now() });
  return v;
}

/** Call after changing a user's role, ban or deleting them. */
export function invalidateUserState(uid: string) {
  stateCache.delete(uid);
}

/* ───────── authorization helpers (use in every server action / route) ───────── */

const RANK: Record<UserRole, number> = { user: 0, analyst: 1, admin: 2 };

export async function requireRole(min: UserRole) {
  const session = await auth();
  const user = session?.user;
  if (!user?.id || RANK[user.role ?? "user"] < RANK[min]) throw new Error("forbidden");
  return { id: user.id, role: user.role, email: user.email ?? null };
}

export function hasRole(role: UserRole | undefined, min: UserRole) {
  return RANK[role ?? "user"] >= RANK[min];
}

declare module "next-auth" {
  interface Session {
    user: { id: string; role: UserRole } & DefaultSession["user"];
  }
}
