import { notFound } from "next/navigation";
import { auth, hasRole } from "@/auth";
import { fmtNum, Kpi, KpiGrid } from "@/components/admin/widgets";
import { getEngineMetrics, type MetricSource, SOURCES } from "@/lib/engine-metrics";
import { coolingRegistries } from "@/lib/stats";

export const metadata = { title: "Engine · Admin" };

const COLOR: Record<MetricSource, string> = {
  cache: "var(--color-info)",
  dns: "var(--color-faint)",
  rdap: "var(--color-brand)",
  whois: "var(--color-fav)",
  unverified: "var(--color-warn)",
};

const LABEL: Record<MetricSource, string> = {
  cache: "Cache",
  dns: "DNS",
  rdap: "RDAP",
  whois: "WHOIS",
  unverified: "Unverified",
};

const pct = (n: number, total: number) => (total ? `${((n / total) * 100).toFixed(1)}%` : "—");

export default async function EnginePage() {
  const session = await auth();
  if (!hasRole(session?.user?.role, "analyst")) notFound();

  const [m, cooling] = await Promise.all([getEngineMetrics(14), coolingRegistries()]);

  const total = SOURCES.reduce((a, s) => a + m.totals[s], 0);
  const registry = m.totals.rdap + m.totals.whois;
  const maxDay = Math.max(1, ...m.days.map((d) => SOURCES.reduce((a, s) => a + d[s], 0)));

  return (
    <div className="space-y-6">
      <KpiGrid>
        <Kpi label="Answers · 14d" value={total} sub="domains answered" trend={m.days.map((d) => SOURCES.reduce((a, s) => a + d[s], 0))} />
        <Kpi label="Cache hit rate" value={pct(m.totals.cache, total)} sub={`${fmtNum(m.totals.cache)} from cache`} />
        <Kpi label="Registry checks" value={registry} sub={`${pct(registry, total)} of answers`} accent />
        <Kpi label="Unverified" value={pct(m.totals.unverified, total)} sub={`${fmtNum(m.totals.unverified)} without a registry answer`} />
      </KpiGrid>

      {/* ── source mix per day ── */}
      <section className="rounded-card border border-line bg-surface p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <p className="eyebrow">Answers by source</p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
            {SOURCES.map((s) => (
              <li key={s} className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm" style={{ background: COLOR[s] }} aria-hidden />
                {LABEL[s]}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-5 flex h-40 items-end gap-[3px] border-b border-line" role="img" aria-label="Answers by source, last 14 days">
          {m.days.map((d) => {
            const sum = SOURCES.reduce((a, s) => a + d[s], 0);
            return (
              <div
                key={d.date}
                className="flex h-full flex-1 flex-col-reverse overflow-hidden"
                title={`${d.date}: ${SOURCES.map((s) => `${LABEL[s]} ${d[s]}`).join(" · ")}`}
              >
                <div className="flex flex-col-reverse" style={{ height: `${(sum / maxDay) * 100}%` }}>
                  {SOURCES.map((s) => (d[s] ? <div key={s} style={{ height: `${(d[s] / sum) * 100}%`, background: COLOR[s] }} /> : null))}
                </div>
                {!sum && <div className="h-px bg-raised" />}
              </div>
            );
          })}
        </div>
        <div className="mt-1.5 flex justify-between font-mono text-[10px] text-faint">
          <span>{m.days[0]?.date.slice(5)}</span>
          <span>max {fmtNum(maxDay)}</span>
          <span>{m.days.at(-1)?.date.slice(5)}</span>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* ── latency per source ── */}
        <section className="rounded-card border border-line bg-surface">
          <p className="eyebrow px-5 pt-5">Latency per source</p>
          <table className="mt-3 w-full text-sm">
            <thead>
              <tr className="border-y border-line text-left text-[12px] text-faint">
                <th className="px-5 py-2 font-normal">Source</th>
                <th className="px-5 py-2 text-right font-normal">Answers</th>
                <th className="px-5 py-2 text-right font-normal">Share</th>
                <th className="px-5 py-2 text-right font-normal">Avg. time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {SOURCES.map((s) => (
                <tr key={s}>
                  <td className="px-5 py-2.5">
                    <span className="inline-flex items-center gap-2">
                      <span className="h-2 w-2 rounded-sm" style={{ background: COLOR[s] }} aria-hidden />
                      {LABEL[s]}
                    </span>
                  </td>
                  <td className="px-5 py-2.5 text-right font-mono tabular-nums">{fmtNum(m.totals[s])}</td>
                  <td className="px-5 py-2.5 text-right font-mono tabular-nums text-muted">{pct(m.totals[s], total)}</td>
                  <td className="px-5 py-2.5 text-right font-mono tabular-nums">{m.avgMs[s] === null ? "—" : `${fmtNum(m.avgMs[s]!)} ms`}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="px-5 py-3 text-[12px] text-faint">Time from request start until the answer was streamed.</p>
        </section>

        {/* ── registry cooldowns ── */}
        <section className="rounded-card border border-line bg-surface">
          <p className="eyebrow px-5 pt-5">Rate-limited registries</p>
          {cooling.length === 0 ? (
            <p className="flex items-center gap-2 px-5 py-6 text-sm text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-ok" aria-hidden />
              All RDAP registries are answering.
            </p>
          ) : (
            <table className="mt-3 w-full text-sm">
              <thead>
                <tr className="border-y border-line text-left text-[12px] text-faint">
                  <th className="px-5 py-2 font-normal">Host</th>
                  <th className="px-5 py-2 text-right font-normal">Cooldown left</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {cooling
                  .sort((a, b) => b.ttl - a.ttl)
                  .map((c) => (
                    <tr key={c.host}>
                      <td className="max-w-0 truncate px-5 py-2.5 font-mono text-[13px] text-muted">{c.host}</td>
                      <td className="px-5 py-2.5 text-right font-mono tabular-nums text-warn">
                        {c.ttl >= 3600 ? `${Math.floor(c.ttl / 3600)} h ${Math.ceil((c.ttl % 3600) / 60)} min` : `${Math.ceil(c.ttl / 60)} min`}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}
          <p className="px-5 py-3 text-[12px] text-faint">A registry that answers 429 with a long Retry-After is skipped until the cooldown ends. Its names fall back to WHOIS.</p>
        </section>
      </div>

      <p className="text-[12px] leading-5 text-faint">Anonymous daily counters per source. No domains, IPs or user ids. Expire after 40 days.</p>
    </div>
  );
}
