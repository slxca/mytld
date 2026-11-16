// Applies pending Drizzle migrations at container start. Idempotent: already-applied
// migrations are skipped (tracked in drizzle.__drizzle_migrations).
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("[migrate] DATABASE_URL is not set");
  process.exit(1);
}

const client = postgres(url, { max: 1, onnotice: () => {} });
try {
  // Serialize concurrent containers (rolling deploys) with an advisory lock.
  await client`select pg_advisory_lock(726354)`;
  await migrate(drizzle(client), { migrationsFolder: new URL("../drizzle", import.meta.url).pathname });
  console.log("[migrate] database is up to date");
} catch (e) {
  console.error("[migrate] failed:", e);
  process.exitCode = 1;
} finally {
  await client.end({ timeout: 5 });
}
