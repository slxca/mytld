import {
  boolean,
  index,
  jsonb,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { AdapterAccountType } from "next-auth/adapters";

/* ───────────── Auth.js tables (shape required by @auth/drizzle-adapter) ───────────── */

export const userRole = pgEnum("user_role", ["user", "analyst", "admin"]);
export type UserRole = (typeof userRole.enumValues)[number];

export const users = pgTable("user", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  image: text("image"),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  role: userRole("role").default("user").notNull(),
  bannedAt: timestamp("banned_at", { mode: "date" }),
  banReason: text("ban_reason"),
  lastSeenAt: timestamp("last_seen_at", { mode: "date" }),
  /** Public API balance. One token per checked TLD. */
  apiCredits: integer("api_credits").default(25_000).notNull(),
  /** Admin switch: false blocks all API requests of this user. */
  apiEnabled: boolean("api_enabled").default(true).notNull(),
  /** Per-user requests per minute. null = global default from settings. */
  apiRateLimit: integer("api_rate_limit"),
});

export const accounts = pgTable(
  "account",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccountType>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (t) => [
    primaryKey({ columns: [t.provider, t.providerAccountId] }),
    index("account_user_idx").on(t.userId),
  ],
);

/** Only used if session strategy is switched to "database" (we use JWT for zero-DB session reads). */
export const sessions = pgTable("session", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

/** Required for the Resend magic-link provider. */
export const verificationTokens = pgTable(
  "verificationToken",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.identifier, t.token] })],
);

/* ───────────── App tables ───────────── */

export const favoriteKind = pgEnum("favorite_kind", ["domain", "tld"]);

export const favorites = pgTable(
  "favorite",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: favoriteKind("kind").notNull(),
    /** "hello.com" for kind=domain, "com" (no dot) for kind=tld. Always lowercase ASCII/punycode. */
    value: text("value").notNull(),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("favorite_user_kind_value_uq").on(t.userId, t.kind, t.value)],
);

export type Favorite = typeof favorites.$inferSelect;

/** Append-only record of admin actions (accountability, Art. 5(2) GDPR). */
export const adminLog = pgTable(
  "admin_log",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    actorId: text("actor_id").references(() => users.id, { onDelete: "set null" }),
    actorEmail: text("actor_email"),
    action: text("action").notNull(),
    targetId: text("target_id"),
    targetEmail: text("target_email"),
    detail: text("detail"),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  },
  (t) => [index("admin_log_created_idx").on(t.createdAt)],
);

/* ───────────── Public API ───────────── */

/** API keys. Only a SHA-256 hash is stored; the plain key is shown once on creation. */
export const apiKeys = pgTable(
  "api_key",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    /** First characters of the key, safe to display ("mytld_AbC12…"). */
    prefix: text("prefix").notNull(),
    hash: text("hash").notNull(),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
    lastUsedAt: timestamp("last_used_at", { mode: "date" }),
  },
  (t) => [uniqueIndex("api_key_hash_uq").on(t.hash), index("api_key_user_idx").on(t.userId)],
);

/** One row per authenticated API request (usage dashboard). */
export const apiRequests = pgTable(
  "api_request",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    keyId: text("key_id").references(() => apiKeys.id, { onDelete: "set null" }),
    /** Set instead of keyId when the request used an OAuth token (MCP only). */
    grantId: text("grant_id").references(() => oauthGrants.id, { onDelete: "set null" }),
    /** "api" or "mcp". */
    source: text("source").default("api").notNull(),
    filter: text("filter").notNull(),
    name: text("name"),
    tlds: integer("tlds").default(0).notNull(),
    cost: integer("cost").default(0).notNull(),
    status: integer("status").notNull(),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  },
  (t) => [index("api_request_user_created_idx").on(t.userId, t.createdAt)],
);

/** Admin-editable app settings. One row per key, value is JSON. */
export const appSettings = pgTable("app_setting", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow().notNull(),
  updatedBy: text("updated_by").references(() => users.id, { onDelete: "set null" }),
});

/* ───────────── OAuth (MCP only) ───────────── */

/**
 * OAuth clients: registered via Dynamic Client Registration ("dcr"), or a cached
 * Client ID Metadata Document ("cimd", the id is then the document's HTTPS URL).
 * All clients are public (PKCE, no secret).
 */
export const oauthClients = pgTable("oauth_client", {
  id: text("id").primaryKey(),
  kind: text("kind").$type<"dcr" | "cimd">().notNull(),
  name: text("name").notNull(),
  uri: text("uri"),
  logoUri: text("logo_uri"),
  redirectUris: jsonb("redirect_uris").$type<string[]>().notNull(),
  /** When a CIMD document was last fetched; refetched after 24 h. */
  fetchedAt: timestamp("fetched_at", { mode: "date" }),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  lastUsedAt: timestamp("last_used_at", { mode: "date" }),
});

/** A user's consent for one client ("connected app"). Revoking it kills all its tokens. */
export const oauthGrants = pgTable(
  "oauth_grant",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    clientId: text("client_id")
      .notNull()
      .references(() => oauthClients.id, { onDelete: "cascade" }),
    scope: text("scope").notNull(),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
    lastUsedAt: timestamp("last_used_at", { mode: "date" }),
    /** Refresh chains end here at the latest, however often they rotate. */
    expiresAt: timestamp("expires_at", { mode: "date" }).notNull(),
    revokedAt: timestamp("revoked_at", { mode: "date" }),
  },
  (t) => [index("oauth_grant_user_idx").on(t.userId), uniqueIndex("oauth_grant_user_client_uq").on(t.userId, t.clientId)],
);

/**
 * Authorization codes. Single use: consumed with DELETE … RETURNING, so two
 * concurrent token requests can never both succeed. Only the hash is stored.
 */
export const oauthCodes = pgTable("oauth_code", {
  hash: text("hash").primaryKey(),
  grantId: text("grant_id")
    .notNull()
    .references(() => oauthGrants.id, { onDelete: "cascade" }),
  redirectUri: text("redirect_uri").notNull(),
  codeChallenge: text("code_challenge").notNull(),
  resource: text("resource").notNull(),
  expiresAt: timestamp("expires_at", { mode: "date" }).notNull(),
});

/** Access and refresh tokens. Only the SHA-256 hash is stored. */
export const oauthTokens = pgTable(
  "oauth_token",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    grantId: text("grant_id")
      .notNull()
      .references(() => oauthGrants.id, { onDelete: "cascade" }),
    kind: text("kind").$type<"access" | "refresh">().notNull(),
    hash: text("hash").notNull(),
    expiresAt: timestamp("expires_at", { mode: "date" }).notNull(),
    /** Refresh tokens: set once used. Using it again means it leaked → revoke the grant. */
    usedAt: timestamp("used_at", { mode: "date" }),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("oauth_token_hash_uq").on(t.hash), index("oauth_token_grant_idx").on(t.grantId)],
);
