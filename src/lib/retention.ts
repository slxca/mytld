import "server-only";
import { lt } from "drizzle-orm";
import { adminLog, apiRequests, db, verificationTokens } from "@/db";
import { purgeExpired as purgeOAuth } from "@/lib/oauth/tokens";
import { getSettings } from "@/lib/settings";

export type PurgeResult = { apiRequests: number; auditLog: number; verificationTokens: number };

const DAY_MS = 86_400_000;

/**
 * Storage limitation (Art. 5(1)(e) GDPR): deletes API request logs and audit entries
 * older than the configured retention, plus expired sign-in links and OAuth codes/tokens.
 */
export async function purgeExpired(): Promise<PurgeResult> {
  const settings = await getSettings();
  const now = Date.now();

  const [requests, audit, tokens] = await Promise.all([
    db
      .delete(apiRequests)
      .where(lt(apiRequests.createdAt, new Date(now - settings.apiLogRetentionDays * DAY_MS)))
      .returning({ id: apiRequests.id }),
    db
      .delete(adminLog)
      .where(lt(adminLog.createdAt, new Date(now - settings.auditLogRetentionDays * DAY_MS)))
      .returning({ id: adminLog.id }),
    db.delete(verificationTokens).where(lt(verificationTokens.expires, new Date(now))).returning({ token: verificationTokens.token }),
    purgeOAuth(),
  ]);

  return { apiRequests: requests.length, auditLog: audit.length, verificationTokens: tokens.length };
}

const INTERVAL_MS = 6 * 3_600_000;

/** Runs the purge shortly after boot and then every 6 hours. Safe to call once per process. */
export function scheduleRetention() {
  const g = globalThis as unknown as { retentionTimer?: NodeJS.Timeout };

  if (g.retentionTimer) {
    return;
  }

  const run = () => purgeExpired().catch((err) => console.error("[retention] purge failed", err));

  setTimeout(run, 60_000).unref();
  g.retentionTimer = setInterval(run, INTERVAL_MS);
  g.retentionTimer.unref();
}
