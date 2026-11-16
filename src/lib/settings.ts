import "server-only";
import { z } from "zod";
import { appSettings, db } from "@/db";

/**
 * Admin-editable settings. Stored as one JSON value per key in `app_setting`,
 * read through a short in-process cache so hot paths (the API) don't hit the DB.
 */
export const SettingsSchema = z.object({
  /** Kill switch for the public API. */
  apiEnabled: z.boolean(),
  /** Tokens a new account starts with. */
  defaultCredits: z.number().int().min(0).max(10_000_000),
  /** Requests per minute per account, unless the user has an override. */
  apiRateLimit: z.number().int().min(1).max(10_000),
  /** Max TLDs per API request. */
  maxTldsPerRequest: z.number().int().min(1).max(500),
  /** New accounts can be created. Existing users can always sign in. */
  signupsEnabled: z.boolean(),
  /** Storage limitation (Art. 5(1)(e) GDPR): API request log is deleted after this many days. */
  apiLogRetentionDays: z.number().int().min(7).max(365),
  /** Admin audit log retention in days. */
  auditLogRetentionDays: z.number().int().min(30).max(1095),
});

export type Settings = z.infer<typeof SettingsSchema>;

export const DEFAULT_SETTINGS: Settings = {
  apiEnabled: true,
  defaultCredits: 25_000,
  apiRateLimit: Number(process.env.API_RATE_LIMIT ?? 60),
  maxTldsPerRequest: 100,
  signupsEnabled: true,
  apiLogRetentionDays: 90,
  auditLogRetentionDays: 365,
};

const TTL_MS = 30_000;
const g = globalThis as unknown as { settingsCache?: { value: Settings; at: number } };

export async function getSettings(): Promise<Settings> {
  const hit = g.settingsCache;

  if (hit && Date.now() - hit.at < TTL_MS) {
    return hit.value;
  }

  let value = DEFAULT_SETTINGS;

  try {
    const rows = await db.select({ key: appSettings.key, value: appSettings.value }).from(appSettings);
    const stored = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    const parsed = SettingsSchema.partial().safeParse(stored);
    value = { ...DEFAULT_SETTINGS, ...(parsed.success ? parsed.data : {}) };
  } catch {
    // DB unreachable: fall back to defaults rather than taking the site down.
  }

  g.settingsCache = { value, at: Date.now() };
  return value;
}

/** Persists the given keys and drops the cache. Returns the full, updated settings. */
export async function saveSettings(patch: Partial<Settings>, actorId: string): Promise<Settings> {
  const entries = Object.entries(patch);

  await db.transaction(async (tx) => {
    for (const [key, value] of entries) {
      await tx
        .insert(appSettings)
        .values({ key, value, updatedBy: actorId, updatedAt: new Date() })
        .onConflictDoUpdate({ target: appSettings.key, set: { value, updatedBy: actorId, updatedAt: new Date() } });
    }
  });

  g.settingsCache = undefined;
  return getSettings();
}
