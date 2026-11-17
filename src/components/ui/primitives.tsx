import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";

/**
 * Shared building blocks for the redesign (REDESIGN.md §2.2).
 * Server-safe: no hooks, no "use client". Only semantic color tokens.
 */

function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

/* ── Status ─────────────────────────────────────────────────── */

export type Status = "available" | "taken" | "unknown" | "pending";

const STATUS_TEXT: Record<Status, string> = {
  available: "text-ok",
  taken: "text-danger",
  unknown: "text-warn",
  pending: "text-faint",
};

const STATUS_DOT: Record<Status, string> = {
  available: "bg-ok",
  taken: "bg-danger",
  unknown: "bg-warn",
  pending: "bg-line-strong animate-pulse",
};

const STATUS_PILL: Record<Status, string> = {
  available: "bg-ok/12 text-ok border-ok/25",
  taken: "bg-danger/10 text-danger border-danger/20",
  unknown: "bg-warn/10 text-warn border-warn/25",
  pending: "bg-raised text-faint border-line",
};

export function StatusDot({ status, className }: { status: Status; className?: string }) {
  return <span aria-hidden className={cx("inline-block h-1.5 w-1.5 shrink-0 rounded-full transition-colors", STATUS_DOT[status], className)} />;
}

export function StatusBadge({ status, children, className }: { status: Status; children: ReactNode; className?: string }) {
  return (
    <span className={cx("inline-flex h-6 items-center gap-1.5 rounded-ctl border px-2 text-xs font-medium transition-colors", STATUS_PILL[status], className)}>
      <StatusDot status={status} />
      {children}
    </span>
  );
}

export function statusText(status: Status) {
  return STATUS_TEXT[status];
}

/* ── Button ─────────────────────────────────────────────────── */

type Variant = "primary" | "brand" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md";

const VARIANT: Record<Variant, string> = {
  primary: "bg-accent text-accent-ink hover:opacity-90",
  brand: "bg-brand text-brand-ink hover:opacity-90",
  secondary: "border border-line bg-surface text-fg hover:border-line-strong hover:bg-raised",
  ghost: "text-muted hover:bg-raised hover:text-fg",
  danger: "border border-danger/30 bg-danger/10 text-danger hover:bg-danger/20",
};

const SIZE: Record<Size, string> = {
  sm: "h-7 px-2.5 text-xs gap-1.5",
  md: "h-9 px-3.5 text-sm gap-2",
};

export function buttonClass(variant: Variant = "secondary", size: Size = "md", className?: string) {
  return cx(
    "inline-flex items-center justify-center rounded-ctl font-medium whitespace-nowrap transition-[background-color,border-color,color,opacity] duration-150 ease-snappy",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-50",
    VARIANT[variant],
    SIZE[size],
    className,
  );
}

export function Button({ variant, size, className, type = "button", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button type={type} className={buttonClass(variant, size, className)} {...rest} />;
}

/* ── Chip (filter toggle with count) ────────────────────────── */

export function Chip({
  active,
  count,
  status,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean; count?: number; status?: Status }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cx(
        "inline-flex h-7 items-center gap-1.5 rounded-ctl border px-2.5 text-xs transition-colors",
        active ? "border-line-strong bg-raised text-fg" : "border-line text-muted hover:border-line-strong hover:text-fg",
        className,
      )}
      {...rest}
    >
      {status && <StatusDot status={status} />}
      {children}
      {count !== undefined && <span className="font-mono text-[11px] tabular-nums text-faint">{count}</span>}
    </button>
  );
}

/* ── Card / Section ─────────────────────────────────────────── */

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("rounded-card border border-line bg-surface", className)} {...rest} />;
}

export function CardHeader({ title, description, action }: { title: ReactNode; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
      <div className="min-w-0">
        <h2 className="text-sm font-semibold text-fg">{title}</h2>
        {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/* ── Stat card (admin KPIs) ─────────────────────────────────── */

export function StatCard({ label, value, delta, children }: { label: string; value: ReactNode; delta?: number; children?: ReactNode }) {
  return (
    <Card className="p-4">
      <div className="eyebrow">{label}</div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="font-display text-2xl font-semibold tabular-nums text-fg">{value}</span>
        {delta !== undefined && (
          <span className={cx("font-mono text-xs tabular-nums", delta >= 0 ? "text-ok" : "text-danger")}>
            {delta >= 0 ? "▲" : "▼"} {Math.abs(delta).toFixed(0)}%
          </span>
        )}
      </div>
      {children && <div className="mt-3">{children}</div>}
    </Card>
  );
}

/* ── Sparkline (tiny inline SVG, no chart lib) ──────────────── */

export function Sparkline({ values, className = "h-8 w-full", stroke = "var(--color-brand)" }: { values: number[]; className?: string; stroke?: string }) {
  if (values.length < 2) return null;

  const max = Math.max(...values, 1);
  const step = 100 / (values.length - 1);
  const points = values.map((v, i) => `${(i * step).toFixed(2)},${(30 - (v / max) * 28).toFixed(2)}`).join(" ");

  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className={className} aria-hidden>
      <polyline points={`0,30 ${points} 100,30`} fill={stroke} fillOpacity="0.08" stroke="none" />
      <polyline points={points} fill="none" stroke={stroke} strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

/* ── Kbd ────────────────────────────────────────────────────── */

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="kbd">{children}</kbd>;
}
