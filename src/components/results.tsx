"use client";

import { memo } from "react";
import type { DomainResult } from "@/lib/domain";
import type { FavoriteItem } from "@/lib/favorites";

export interface Row {
  domain: string;
  tld: string;
  result?: DomainResult;
  pinned: boolean;
}

type Bucket = "available" | "checking" | "unverified" | "taken";

export function bucketOf(r?: DomainResult): Bucket {
  if (!r) return "checking";
  if (r.status === "available") return "available";
  if (r.status === "taken") return "taken";
  return "unverified";
}

const SECTION: Record<Bucket, { title: string; hint?: string }> = {
  available: { title: "Available" },
  checking: { title: "Checking" },
  unverified: { title: "Unverified", hint: "No DNS record, but the registry didn't confirm — this does not mean the domain is free." },
  taken: { title: "Taken" },
};

/**
 * Results as sections of .tld tiles. The name is written once in the heading;
 * each tile only carries the ending, so 640 results stay scannable.
 * Click a tile to save that domain, hover its corner to pin the ending.
 */
export function ResultSections({
  rows,
  isFav,
  onToggle,
}: {
  rows: Row[];
  isFav: (f: FavoriteItem) => boolean;
  onToggle: (f: FavoriteItem) => void;
}) {
  const buckets: Record<Bucket, Row[]> = { available: [], checking: [], unverified: [], taken: [] };
  for (const row of rows) buckets[bucketOf(row.result)].push(row);

  return (
    <div className="space-y-10">
      {(Object.keys(SECTION) as Bucket[]).map((b) => {
        const list = buckets[b];
        if (!list.length) return null;
        return (
          <section key={b}>
            <div className="flex items-baseline gap-2.5">
              <h3 className={`eyebrow ${b === "available" ? "!text-brand" : b === "unverified" ? "!text-amber-300/80" : ""}`}>{SECTION[b].title}</h3>
              <span className="font-mono text-[11px] text-faint">{list.length}</span>
              {b === "checking" && <span className="h-1 w-1 animate-pulse rounded-full bg-faint" />}
            </div>
            {SECTION[b].hint && <p className="mt-1.5 max-w-[34rem] text-[12px] leading-5 text-faint">{SECTION[b].hint}</p>}
            <div className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-1.5">
              {list.map((row) => (
                <Tile
                  key={row.domain}
                  row={row}
                  bucket={b}
                  saved={isFav({ kind: "domain", value: row.domain })}
                  pinnedTld={isFav({ kind: "tld", value: row.tld })}
                  onToggle={onToggle}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

const TILE_STYLE: Record<Bucket, string> = {
  available: "border-brand/35 bg-brand/[0.05] text-brand hover:border-brand/70 hover:bg-brand/10",
  checking: "border-line text-faint",
  unverified: "border-amber-300/25 bg-amber-300/[0.03] text-amber-200/80 hover:border-amber-300/50",
  taken: "border-line bg-transparent text-faint hover:border-line-strong hover:text-muted",
};

const Tile = memo(function Tile({
  row,
  bucket,
  saved,
  pinnedTld,
  onToggle,
}: {
  row: Row;
  bucket: Bucket;
  saved: boolean;
  pinnedTld: boolean;
  onToggle: (f: FavoriteItem) => void;
}) {
  const title =
    bucket === "available"
      ? `${row.domain} — available (confirmed by the registry). Click to save.`
      : bucket === "taken"
        ? `${row.domain} — taken. Click to save it anyway.`
        : bucket === "unverified"
          ? `${row.domain} — couldn't be verified. Click to save.`
          : `${row.domain} — checking…`;
  return (
    <div className={`group relative flex h-9 items-center rounded-[5px] border transition-colors ${TILE_STYLE[bucket]} ${saved ? "!border-solid" : ""}`}>
      <button
        type="button"
        onClick={() => onToggle({ kind: "domain", value: row.domain })}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${row.domain} from saved` : `Save ${row.domain}`}
        title={title}
        className="flex h-full min-w-0 flex-1 items-center gap-1.5 pl-2.5 pr-1 text-left"
      >
        <span className="truncate font-mono text-[13px]">.{row.tld}</span>
        {saved && (
          <svg viewBox="0 0 16 16" className="h-3 w-3 shrink-0" fill="currentColor" aria-hidden>
            <path d="m8 1.8 1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6L8 1.8Z" />
          </svg>
        )}
      </button>
      <button
        type="button"
        onClick={() => onToggle({ kind: "tld", value: row.tld })}
        aria-pressed={pinnedTld}
        aria-label={pinnedTld ? `Unpin .${row.tld}` : `Pin .${row.tld} — always checked and shown first`}
        title={pinnedTld ? `Unpin .${row.tld}` : `Pin .${row.tld}`}
        className={`mr-1 grid h-6 w-6 shrink-0 place-items-center rounded transition-opacity hover:bg-white/10 ${
          pinnedTld ? "opacity-90" : "opacity-0 focus-visible:opacity-100 group-hover:opacity-60 hover:!opacity-100"
        }`}
      >
        <svg viewBox="0 0 16 16" className="h-3 w-3" fill={pinnedTld ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden>
          <path d="M6 2h4l-.5 4 2.5 2.5H4L6.5 6 6 2Z" />
          <path d="M8 8.5V14" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
});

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
      <span className="flex items-center gap-2 text-[13px] text-amber-300/80" title="No DNS record, but the registry didn't confirm. A missing DNS record doesn't mean the domain is free.">
        <span className="h-1.5 w-1.5 rounded-full border border-amber-300/80" /> Unverified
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
      <button type="button" onClick={onRemove} aria-label={`Remove ${domain}`} className="rounded p-1 text-faint opacity-0 transition hover:text-rose-300 focus-visible:opacity-100 group-hover:opacity-100">
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          <path d="M4 4l8 8M12 4l-8 8" />
        </svg>
      </button>
    </div>
  );
}
