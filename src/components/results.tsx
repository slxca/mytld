"use client";

import type { DomainResult } from "@/lib/domain";

export interface Row {
  domain: string;
  tld: string;
  result?: DomainResult;
  pinned: boolean;
}

/* ── compact full-domain row (saved lists) ── */

export function StatusCell({ result }: { result?: DomainResult }) {
  if (!result)
    return (
      <span className="flex items-center gap-2 text-[13px] text-faint">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-faint" /> Checking
      </span>
    );
  if (result.status === "available")
    return (
      <span className="flex items-center gap-2 text-[13px] text-brand" title={`Confirmed by the registry (${result.source === "cache" ? "cached" : result.source.toUpperCase()})`}>
        <span className="h-1.5 w-1.5 rounded-full bg-brand" /> Available
      </span>
    );
  if (result.status === "taken")
    return (
      <span className="flex items-center gap-2 text-[13px] text-muted">
        <span className="h-1.5 w-1.5 rounded-full bg-faint" /> Taken
      </span>
    );
  if (result.noDns)
    return (
      <span className="flex items-center gap-2 text-[13px] text-warn/80" title="No DNS record, but the registry didn't confirm. A missing DNS record doesn't mean the domain is free.">
        <span className="h-1.5 w-1.5 rounded-full border border-warn/80" /> Unverified
      </span>
    );
  return (
    <span className="flex items-center gap-2 text-[13px] text-faint" title="Neither DNS nor the registry gave a clear answer">
      <span className="h-1.5 w-1.5 rounded-full border border-faint" /> Unknown
    </span>
  );
}

export function SavedRow({
  domain,
  result,
  onRemove,
  href,
}: {
  domain: string;
  result?: DomainResult;
  onRemove: () => void;
  href?: string;
}) {
  const name = domain.slice(0, domain.indexOf("."));
  const free = result?.status === "available";
  const label = (
    <>
      {name}
      <span className={free ? "text-brand" : "text-faint"}>{domain.slice(name.length)}</span>
    </>
  );
  return (
    <div className="group flex h-[46px] items-center gap-3 border-b border-line px-3 last:border-b-0 hover:bg-raised">
      {href ? (
        <a href={href} className={`min-w-0 flex-1 truncate font-mono text-[14px] ${free ? "text-fg" : "text-muted"}`} title={`Search “${name}”`}>
          {label}
        </a>
      ) : (
        <span className={`min-w-0 flex-1 truncate font-mono text-[14px] ${free ? "text-fg" : "text-muted"}`}>{label}</span>
      )}
      <StatusCell result={result} />
      <button type="button" onClick={onRemove} aria-label={`Remove ${domain}`} className="rounded p-1 text-faint opacity-0 transition hover:text-danger focus-visible:opacity-100 group-hover:opacity-100">
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          <path d="M4 4l8 8M12 4l-8 8" />
        </svg>
      </button>
    </div>
  );
}
