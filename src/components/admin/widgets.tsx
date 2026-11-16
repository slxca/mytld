const nf = new Intl.NumberFormat("en-US");

export function fmtNum(n: number) {
  return nf.format(n);
}

export function KpiGrid({ children }: { children: React.ReactNode }) {
  return <section className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-4">{children}</section>;
}

export function Kpi({ label, value, sub, accent = false }: { label: string; value: string | number; sub?: string; accent?: boolean }) {
  return (
    <div className="bg-bg px-5 py-5">
      <p className="eyebrow !text-faint">{label}</p>
      <p className={`mt-2 font-display text-3xl font-bold tracking-[-0.04em] tabular-nums ${accent ? "text-brand" : ""}`}>
        {typeof value === "number" ? nf.format(value) : value}
      </p>
      {sub && <p className="mt-1 text-xs text-faint">{sub}</p>}
    </div>
  );
}

export function Chart({ title, points, unit = "" }: { title: string; points: { date: string; value: number }[]; unit?: string }) {
  const max = Math.max(1, ...points.map((p) => p.value));

  return (
    <section>
      <div className="flex items-baseline justify-between">
        <p className="eyebrow">{title}</p>
        <p className="font-mono text-[11px] text-faint">{points.length} days · UTC</p>
      </div>
      <div className="mt-4 flex h-32 items-end gap-[3px] border-b border-line" role="img" aria-label={`${title}, last ${points.length} days`}>
        {points.map((p) => (
          <div key={p.date} className="group relative flex h-full flex-1 items-end" title={`${p.date}: ${nf.format(p.value)}${unit}`}>
            <div
              className={`w-full rounded-t-[2px] transition-colors ${p.value ? "bg-brand/70 group-hover:bg-brand" : "bg-raised"}`}
              style={{ height: `${Math.max(p.value ? 4 : 1, (p.value / max) * 100)}%` }}
            />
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

export function Ranking({ title, rows, empty = "No data yet." }: { title: string; rows: [string, number][]; empty?: string }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));

  return (
    <section>
      <p className="eyebrow">{title}</p>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-faint">{empty}</p>
      ) : (
        <ul className="mt-3 space-y-1.5">
          {rows.map(([k, v]) => (
            <li key={k} className="relative flex h-7 items-center justify-between overflow-hidden rounded px-2.5 text-sm">
              <span className="absolute inset-y-0 left-0 bg-raised" style={{ width: `${(v / max) * 100}%` }} />
              <span className="relative truncate font-mono text-muted">{k}</span>
              <span className="relative font-mono text-fg">{nf.format(v)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function Badge({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "brand" | "warn" | "danger" }) {
  const cls = {
    neutral: "border-line text-faint",
    brand: "border-brand/30 bg-brand/10 text-brand",
    warn: "border-amber-300/25 bg-amber-300/10 text-amber-200",
    danger: "border-rose-400/25 bg-rose-500/10 text-rose-300",
  }[tone];

  return <span className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase leading-none tracking-wider ${cls}`}>{children}</span>;
}
