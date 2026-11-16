import { notFound } from "next/navigation";
import { auth, hasRole } from "@/auth";
import { getStats } from "@/lib/stats";

const nf = new Intl.NumberFormat("en");

export default async function AdminStatsPage() {
  const session = await auth();
  if (!hasRole(session?.user?.role, "analyst")) notFound();
  const s = await getStats();
  const req14 = s.usage.requests.reduce((a, p) => a + p.value, 0);
  const dom14 = s.usage.domains.reduce((a, p) => a + p.value, 0);

  return (
    <div className="space-y-12">
      <section className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-4">
        <Kpi label="Users" value={s.users.total} sub={`+${s.users.new7} this week`} />
        <Kpi label="Active · 7d" value={s.users.active7} sub={`${s.users.new30} new in 30d`} />
        <Kpi label="Searches · 14d" value={req14} sub={`${nf.format(dom14)} domains checked`} />
        <Kpi label="Favorites" value={s.favorites.total} sub={`${s.favorites.users} users with favorites`} />
      </section>

      <div className="grid gap-12 md:grid-cols-2">
        <Chart title="Searches per day" points={s.usage.requests} />
        <Chart title="Sign-ups per day" points={s.signups} />
      </div>

      <div className="grid gap-12 md:grid-cols-3">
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

      <section>
        <p className="eyebrow">Registry health</p>
        {s.cooling.length === 0 ? (
          <p className="mt-3 text-sm text-muted">All RDAP registries are answering. No rate-limit cooldowns active.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line rounded-md border border-line bg-surface">
            {s.cooling.map((c) => (
              <li key={c.host} className="flex justify-between px-4 py-2.5 text-sm">
                <span className="font-mono text-muted">{c.host}</span>
                <span className="text-amber-300/80">rate-limited · {Math.ceil(c.ttl / 60)} min left</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-[12px] leading-5 text-faint">
        Usage counters are anonymous daily totals (no names, IPs or user ids) and expire after 40 days.
      </p>
    </div>
  );
}

function Kpi({ label, value, sub }: { label: string; value: number; sub: string }) {
  return (
    <div className="bg-bg px-5 py-5">
      <p className="eyebrow !text-faint">{label}</p>
      <p className="mt-2 font-display text-3xl font-bold tracking-[-0.04em]">{nf.format(value)}</p>
      <p className="mt-1 text-xs text-faint">{sub}</p>
    </div>
  );
}

function Chart({ title, points }: { title: string; points: { date: string; value: number }[] }) {
  const max = Math.max(1, ...points.map((p) => p.value));
  return (
    <section>
      <div className="flex items-baseline justify-between">
        <p className="eyebrow">{title}</p>
        <p className="font-mono text-[11px] text-faint">14 days</p>
      </div>
      <div className="mt-4 flex h-32 items-end gap-1 border-b border-line" role="img" aria-label={`${title}, last 14 days`}>
        {points.map((p) => (
          <div key={p.date} className="group relative flex h-full flex-1 items-end" title={`${p.date}: ${nf.format(p.value)}`}>
            <div className="w-full rounded-t-[2px] bg-brand/70 transition-colors group-hover:bg-brand" style={{ height: `${Math.max(p.value ? 4 : 1, (p.value / max) * 100)}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between font-mono text-[10px] text-faint">
        <span>{points[0]?.date.slice(5)}</span>
        <span>max {nf.format(max)}</span>
        <span>{points.at(-1)?.date.slice(5)}</span>
      </div>
    </section>
  );
}

function Ranking({ title, rows }: { title: string; rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <section>
      <p className="eyebrow">{title}</p>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-faint">No data yet.</p>
      ) : (
        <ul className="mt-3 space-y-1.5">
          {rows.map(([k, v]) => (
            <li key={k} className="relative flex h-7 items-center justify-between overflow-hidden rounded px-2.5 text-sm">
              <span className="absolute inset-y-0 left-0 bg-raised" style={{ width: `${(v / max) * 100}%` }} />
              <span className="relative font-mono text-muted">{k}</span>
              <span className="relative font-mono text-fg">{nf.format(v)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
