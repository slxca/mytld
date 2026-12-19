import type { ButtonHTMLAttributes, ReactNode } from "react";

/**
 * Shared UI building blocks (status badge, button). Server-safe: no hooks, no "use client".
 * Only semantic color tokens, see globals.css.
 */

function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

/* ── Status ─────────────────────────────────────────────────── */

export type Status = "available" | "taken" | "unknown" | "pending";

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
