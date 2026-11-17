import Link from "next/link";
import { notFound } from "next/navigation";
import { auth, hasRole } from "@/auth";
import { Chart, fmtNum, Kpi, KpiGrid, Ranking } from "@/components/admin/widgets";
import { getApiStats } from "@/lib/admin-data";
import { getStats } from "@/lib/stats";

export const metadata = { title: "Admin" };

export default async function AdminOverviewPage() {
  // Layout and page render in parallel, so the page guards itself too.
  const session = await auth();
  if (!hasRole(session?.user?.role, "analyst")) notFound();

  const [s, api] = await Promise.all([getStats(), getApiStats(14)]);
  const req14 = s.usage.requests.reduce((a, p) => a + p.value, 0);
  const dom14 = s.usage.domains.reduce((a, p) => a + p.value, 0);

  return (
    <div className="space-y-6">
      <KpiGrid>
        <Kpi label="Users" value={s.users.total} sub={`+${s.users.new7} this week`} trend={s.signups.map((p) => p.value)} />
        <Kpi label="Active · 7d" value={s.users.active7} sub={`${s.users.new30} new in 30d`} />
        <Kpi label="Searches · 14d" value={req14} sub={`${fmtNum(dom14)} domains checked`} trend={s.usage.requests.map((p) => p.value)} />
        <Kpi label="API tokens · 14d" value={api.tokens} sub={`${fmtNum(api.requests)} requests`} accent />
      </KpiGrid>

      <div className="grid gap-4 lg:grid-cols-2">
        <Chart title="Searches per day" points={s.usage.requests} />
        <Chart title="Sign-ups per day" points={s.signups} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Ranking title="Most pinned endings" rows={s.topPinned.map((r) => [`.${r.tld}`, r.n])} />
        <Ranking title="Saved domains by ending" rows={s.topSavedTlds.map((r) => [`.${r.tld}`, r.n])} />
        <Ranking
          title="Users by role"
          rows={[
            ["user", s.users.byRole.user ?? 0],
            ["analyst", s.users.byRole.analyst ?? 0],
            ["admin", s.users.byRole.admin ?? 0],
            ["banned", s.users.banned],
          ]}
        />
      </div>

      <section className="grid gap-4 sm:grid-cols-2">
        <Link href="/admin/api" className="group rounded-card border border-line bg-surface p-5 transition-colors hover:border-line-strong hover:bg-raised">
          <p className="eyebrow">API</p>
          <p className="mt-2 text-sm text-muted">
            {fmtNum(api.activeUsers)} active users, {fmtNum(api.keys)} keys, {api.successRate.toFixed(1)}% successful requests.
          </p>
          <p className="mt-4 text-sm text-muted group-hover:text-fg">
            API insights <span aria-hidden>→</span>
          </p>
        </Link>

        <Link href="/admin/engine" className="group rounded-card border border-line bg-surface p-5 transition-colors hover:border-line-strong hover:bg-raised">
          <p className="eyebrow">Registry health</p>
          {s.cooling.length === 0 ? (
            <p className="mt-2 text-sm text-muted">All RDAP registries are answering. No rate-limit cooldowns active.</p>
          ) : (
            <ul className="mt-2 space-y-1.5 text-sm">
              {s.cooling.map((c) => (
                <li key={c.host} className="flex justify-between gap-3">
                  <span className="truncate font-mono text-muted">{c.host}</span>
                  <span className="shrink-0 text-warn/80">{Math.ceil(c.ttl / 60)} min</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-sm text-muted group-hover:text-fg">
            Engine details <span aria-hidden>→</span>
          </p>
        </Link>
      </section>

      <p className="text-[12px] leading-5 text-faint">
        Search counters are anonymous daily totals (no names, IPs or user ids) and expire after 40 days. API figures are aggregates.
      </p>
    </div>
  );
}
