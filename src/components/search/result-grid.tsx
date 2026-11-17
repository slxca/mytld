"use client";

import { type KeyboardEvent, memo, useRef } from "react";
import type { DomainResult } from "@/lib/domain";
import type { FavoriteItem } from "@/lib/favorites";
import { Chip, type Status, StatusDot } from "../ui/primitives";
import { toast } from "../ui/toast";

export interface GridRow {
  domain: string;
  tld: string;
  result?: DomainResult;
}

export type Filter = "all" | "available" | "taken" | "unknown" | "saved";

export function statusOf(r?: DomainResult): Status {
  if (!r) return "pending";
  if (r.status === "available") return "available";
  if (r.status === "taken") return "taken";
  return "unknown";
}

export const STATUS_LABEL: Record<Status, string> = {
  available: "Available",
  taken: "Taken",
  unknown: "Unverified",
  pending: "Checking",
};

export function copyDomain(domain: string) {
  navigator.clipboard.writeText(domain).then(
    () => toast.success(`Copied ${domain}`),
    () => toast.error("Couldn't copy"),
  );
}

/* ── Filter chips with live counts ─────────────────────────── */

export function StatusChips({
  counts,
  value,
  onChange,
}: {
  counts: Record<Filter, number>;
  value: Filter;
  onChange: (f: Filter) => void;
}) {
  const chip = (f: Filter, label: string, status?: Status) => (
    <Chip key={f} active={value === f} count={counts[f]} status={status} onClick={() => onChange(value === f && f !== "all" ? "all" : f)}>
      {label}
    </Chip>
  );

  return (
    <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1">
      {chip("all", "All")}
      {chip("available", "Available", "available")}
      {chip("taken", "Taken", "taken")}
      {counts.unknown > 0 && chip("unknown", "Unverified", "unknown")}
      {counts.saved > 0 && chip("saved", "Saved")}
    </div>
  );
}

/* ── Result grid: 1–3 columns, roving keyboard focus ─────── */

/**
 * Arrow keys move between cells (←→ by one, ↑↓ by one row).
 * Enter opens details, `f` saves, `c` copies.
 */
export function ResultGrid({
  rows,
  isSaved,
  onToggle,
  onOpen,
}: {
  rows: GridRow[];
  isSaved: (domain: string) => boolean;
  onToggle: (f: FavoriteItem) => void;
  onOpen: (domain: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    const index = Number(target.dataset.idx);
    if (Number.isNaN(index) || e.metaKey || e.ctrlKey || e.altKey) return;

    const grid = ref.current!;
    const cols = getComputedStyle(grid).gridTemplateColumns.split(" ").length || 1;
    const step: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols };

    if (e.key in step) {
      const next = grid.querySelector<HTMLElement>(`[data-idx="${index + step[e.key]}"]`);
      if (next) {
        e.preventDefault();
        next.focus();
      }
      return;
    }

    const domain = target.dataset.domain;
    if (!domain) return;

    if (e.key === "f") {
      e.preventDefault();
      onToggle({ kind: "domain", value: domain });
    } else if (e.key === "c") {
      e.preventDefault();
      copyDomain(domain);
    }
  };

  return (
    <div ref={ref} role="list" data-result-grid aria-label="Results" onKeyDown={onKeyDown} className="grid grid-cols-1 gap-x-4 gap-y-1 md:grid-cols-2 lg:grid-cols-3">
      {rows.map((row, i) => (
        <Cell key={row.domain} row={row} index={i} saved={isSaved(row.domain)} onToggle={onToggle} onOpen={onOpen} />
      ))}
    </div>
  );
}

const PILL: Record<Status, string> = {
  available: "border-ok/30 bg-ok/10 text-ok",
  taken: "border-transparent text-danger/80",
  unknown: "border-warn/25 bg-warn/[0.06] text-warn",
  pending: "border-transparent text-faint",
};

const STAR = "m8 1.8 1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6L8 1.8Z";

const Cell = memo(function Cell({
  row,
  index,
  saved,
  onToggle,
  onOpen,
}: {
  row: GridRow;
  index: number;
  saved: boolean;
  onToggle: (f: FavoriteItem) => void;
  onOpen: (domain: string) => void;
}) {
  const status = statusOf(row.result);
  const name = row.domain.slice(0, row.domain.length - row.tld.length - 1);
  const hint =
    status === "unknown" ? "The registry didn't answer. A missing DNS record doesn't mean the domain is free." : status === "available" ? "Confirmed by the registry" : undefined;

  return (
    <div role="listitem" className="group relative flex h-12 items-center gap-3 rounded-card px-3 transition-colors hover:bg-raised has-[:focus-visible]:bg-raised">
      <button
        type="button"
        data-idx={index}
        data-domain={row.domain}
        tabIndex={index === 0 ? 0 : -1}
        onClick={() => onOpen(row.domain)}
        aria-label={`${row.domain}: ${STATUS_LABEL[status]}${saved ? ", saved" : ""}. Enter for details, F to ${saved ? "unsave" : "save"}, C to copy.`}
        title={hint}
        className="flex h-full min-w-0 flex-1 items-center gap-2.5 text-left outline-none after:absolute after:inset-0 after:rounded-card focus-visible:after:ring-1 focus-visible:after:ring-line-strong"
      >
        <StatusDot status={status} />
        <span className={`truncate font-mono text-[14px] ${status === "taken" ? "text-muted" : "text-fg"}`}>
          {name}
          <span className={status === "available" ? "text-ok" : "text-faint"}>.{row.tld}</span>
        </span>
      </button>

      <button
        type="button"
        tabIndex={-1}
        onClick={() => onToggle({ kind: "domain", value: row.domain })}
        aria-label={saved ? `Unsave ${row.domain}` : `Save ${row.domain}`}
        className={`relative z-10 grid h-7 w-7 shrink-0 place-items-center rounded-ctl transition-[opacity,color] hover:bg-line/60 ${
          saved ? "text-fav" : "text-faint opacity-0 hover:text-fg group-hover:opacity-100"
        }`}
      >
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden>
          <path d={STAR} />
        </svg>
      </button>

      <span className={`inline-flex h-7 min-w-[88px] shrink-0 items-center justify-center rounded-ctl border px-2.5 text-xs font-medium transition-colors ${PILL[status]}`}>
        {STATUS_LABEL[status]}
      </span>
    </div>
  );
});
