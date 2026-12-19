"use client";

import type { DomainResult } from "@/lib/domain";
import { statusOf } from "./result-grid";

const TONE = {
  available: "border-ok/30 bg-ok/[0.05]",
  taken: "border-line bg-surface",
  unknown: "border-warn/25 bg-warn/[0.04]",
  pending: "border-line bg-surface",
} as const;

/** The domain the user most likely wants, large: the typed ending, else the next available one. */
export function HeroResult({ domain, result }: { domain: string; result?: DomainResult }) {
  const status = statusOf(result);
  const dot = domain.indexOf(".");

  return (
    <div className={`rounded-card border px-6 py-7 transition-colors sm:px-9 sm:py-10 ${TONE[status]}`}>
      <h2 className="break-all font-display text-[44px] font-bold leading-none tracking-[-0.04em] sm:text-[72px]">
        {domain.slice(0, dot)}
        <span className="text-brand">{domain.slice(dot)}</span>
      </h2>
    </div>
  );
}
