"use client";

import { memo } from "react";
import type { DomainResult } from "@/lib/domain";
import { type Status, StatusDot } from "../ui/primitives";
import { toast } from "../ui/toast";

export interface GridRow {
  domain: string;
  tld: string;
  result?: DomainResult;
}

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

/* ── Result grid: 1–3 columns ── */
export function ResultGrid({
  rows,
  onOpen,
}: {
  rows: GridRow[];
  onOpen: (domain: string) => void;
}) {
  return (
    <div role="list" aria-label="Results" className="grid grid-cols-1 gap-x-4 gap-y-1 md:grid-cols-2 lg:grid-cols-3">
      {rows.map((row) => (
        <Cell key={row.domain} row={row} onOpen={onOpen} />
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

const Cell = memo(function Cell({
  row,
  onOpen,
}: {
  row: GridRow;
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
        onClick={() => onOpen(row.domain)}
        aria-label={`${row.domain}: ${STATUS_LABEL[status]}`}
        title={hint}
        className="flex h-full min-w-0 flex-1 items-center gap-2.5 text-left outline-none after:absolute after:inset-0 after:rounded-card focus-visible:after:ring-1 focus-visible:after:ring-line-strong"
      >
        <StatusDot status={status} />
        <span className={`truncate font-mono text-[14px] ${status === "taken" ? "text-muted" : "text-fg"}`}>
          {name}
          <span className={status === "available" ? "text-ok" : "text-faint"}>.{row.tld}</span>
        </span>
      </button>

      <span className={`inline-flex h-7 min-w-[88px] shrink-0 items-center justify-center rounded-ctl border px-2.5 text-xs font-medium transition-colors ${PILL[status]}`}>
        {STATUS_LABEL[status]}
      </span>
    </div>
  );
});
