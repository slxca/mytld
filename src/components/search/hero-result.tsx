"use client";

import type { DomainResult } from "@/lib/domain";
import type { FavoriteItem } from "@/lib/favorites";
import { Button, StatusBadge } from "../ui/primitives";
import { copyDomain, STATUS_LABEL, statusOf } from "./result-grid";

const SOURCE: Record<string, string> = {
  dns: "via DNS",
  rdap: "confirmed via RDAP",
  whois: "confirmed via WHOIS",
  cache: "from cache",
};

/** The exact match, large: the domain the user most likely wants. */
export function HeroResult({
  domain,
  result,
  saved,
  onToggle,
  onOpen,
}: {
  domain: string;
  result?: DomainResult;
  saved: boolean;
  onToggle: (f: FavoriteItem) => void;
  onOpen: (domain: string) => void;
}) {
  const status = statusOf(result);
  const dot = domain.indexOf(".");

  const detail = !result
    ? "Asking DNS and the registry…"
    : result.status === "unknown"
      ? "The registry didn't answer. No DNS record doesn't mean it's free."
      : (SOURCE[result.source] ?? result.source);

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h2 className="break-all font-mono text-[28px] font-semibold leading-tight tracking-[-0.02em] sm:text-[34px]">
          {domain.slice(0, dot)}
          <span className={status === "available" ? "text-ok" : "text-faint"}>{domain.slice(dot)}</span>
        </h2>
        <div className="mt-2 flex flex-wrap items-center gap-2.5 text-[13px] text-faint">
          <StatusBadge status={status}>{STATUS_LABEL[status]}</StatusBadge>
          <span>{detail}</span>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <Button
          variant="ghost"
          size="md"
          aria-pressed={saved}
          onClick={() => onToggle({ kind: "domain", value: domain })}
          title={saved ? "Remove from saved" : "Save"}
          className={saved ? "!text-fav" : undefined}
        >
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden>
            <path d="m8 1.8 1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6L8 1.8Z" />
          </svg>
          <span className="sr-only sm:not-sr-only">{saved ? "Saved" : "Save"}</span>
        </Button>
        <Button variant={status === "available" ? "primary" : "secondary"} size="md" onClick={() => onOpen(domain)}>
          {status === "available" ? "Register" : "Details"}
        </Button>
        <Button variant="ghost" size="md" onClick={() => copyDomain(domain)} title="Copy">
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden>
            <path d="M5.5 5.5h8v8h-8zM10.5 5.5v-3h-8v8h3" />
          </svg>
          <span className="sr-only sm:not-sr-only">Copy</span>
        </Button>
      </div>
    </div>
  );
}
