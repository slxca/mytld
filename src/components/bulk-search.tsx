"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { isValidDomain } from "@/lib/domain";
import type { FavoriteItem } from "@/lib/favorites";
import { DomainSheet } from "./search/domain-sheet";
import { type Filter, ResultGrid, StatusChips, statusOf } from "./search/result-grid";
import { Button } from "./ui/primitives";
import { toast } from "./ui/toast";
import { useDomainStream } from "./use-domain-stream";

export const BULK_MAX = 500;

/** "Foo", "foo.io", "https://www.Bar.dev/x" → "foo.com", "foo.io", "bar.dev". */
export function parseBulk(text: string): { domains: string[]; invalid: string[] } {
  const domains = new Set<string>();
  const invalid: string[] = [];

  for (const raw of text.split(/[\s,;]+/)) {
    const token = raw
      .trim()
      .toLowerCase()
      .replace(/^[a-z]+:\/\//, "")
      .replace(/^www\./, "")
      .replace(/[/?#].*$/, "");
    if (!token) continue;

    const domain = token.includes(".") ? token : `${token}.com`;
    if (isValidDomain(domain)) domains.add(domain);
    else invalid.push(raw.trim());
  }

  return { domains: [...domains], invalid };
}

interface Fav {
  domains: string[];
  has: (f: FavoriteItem) => boolean;
  toggle: (f: FavoriteItem) => void;
}

/**
 * Results of a bulk check. `domains` changes (a new array) each time the user
 * submits the bulk box; every submit starts a fresh check.
 */
export function BulkResults({ domains, fav }: { domains: string[]; fav: Fav }) {
  const [status, setStatus] = useState<Filter>("all");
  const [open, setOpen] = useState<string | null>(null);
  const stream = useDomainStream();
  const { reset, check } = stream;

  useEffect(() => {
    reset();
    if (domains.length) check(domains);
  }, [domains, reset, check]);

  const rows = useMemo(
    () => domains.map((domain) => ({ domain, tld: domain.slice(domain.indexOf(".") + 1), result: stream.results.get(domain) })),
    [domains, stream.results],
  );

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: rows.length, available: 0, taken: 0, unknown: 0, saved: 0 };
    for (const r of rows) {
      const st = statusOf(r.result);
      if (st !== "pending") c[st]++;
      if (fav.domains.includes(r.domain)) c.saved++;
    }
    return c;
  }, [rows, fav.domains]);

  const visible = rows.filter((r) => (status === "all" ? true : status === "saved" ? fav.domains.includes(r.domain) : statusOf(r.result) === status));
  const done = rows.filter((r) => r.result).length;

  const exportCsv = () => {
    const lines = ["domain,status,verified,source", ...rows.map((r) => `${r.domain},${r.result?.status ?? "pending"},${r.result?.verified ?? false},${r.result?.source ?? ""}`)];
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "mytld-bulk.csv" });
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${rows.length} domains`);
  };

  const isSaved = (d: string) => fav.has({ kind: "domain", value: d });
  const close = useCallback(() => setOpen(null), []);

  if (!domains.length) return null;

  return (
    <section className="mt-8" aria-label="Bulk results">
      <p className="sr-only" aria-live="polite">
        {done < rows.length ? `Checking ${rows.length} domains…` : `${counts.available} available, ${counts.taken} taken.`}
      </p>

      <div className="sticky top-14 z-20 -mx-5 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-bg/90 px-5 py-2.5 backdrop-blur-md">
        <div className="flex min-w-0 items-center gap-3">
          <span className="font-mono text-[11px] tabular-nums text-faint">
            {done}/{rows.length}
          </span>
          <StatusChips counts={counts} value={status} onChange={setStatus} />
        </div>
        <Button variant="secondary" size="sm" onClick={exportCsv} disabled={!done}>
          Export CSV
        </Button>
      </div>

      {stream.error && <p className="mt-3 text-sm text-danger">{stream.error}</p>}

      <div className="-mx-3 mt-3">
        <ResultGrid rows={visible} isSaved={isSaved} onToggle={fav.toggle} onOpen={setOpen} />
      </div>

      {open && <DomainSheet key={open} domain={open} result={stream.results.get(open)} saved={isSaved(open)} onToggle={fav.toggle} onClose={close} />}
    </section>
  );
}
