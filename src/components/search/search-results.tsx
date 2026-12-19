"use client";

import type { DomainResult } from "@/lib/domain";
import { HeroResult } from "./hero-result";
import { type GridRow, ResultGrid } from "./result-grid";

/** Everything below the search box: the hero domain, the grid of endings and the "check all" button. */
export function SearchResults({
  name,
  heroDomain,
  heroResult,
  rows,
  done,
  total,
  allEndings,
  onShowAll,
  onOpen,
}: {
  name: string;
  heroDomain: string;
  heroResult?: DomainResult;
  rows: GridRow[];
  done: number;
  total: number;
  /** Number of endings "Check all" would add up to; `null` once everything is already shown. */
  allEndings: number | null;
  onShowAll: () => void;
  onOpen: (domain: string) => void;
}) {
  return (
    <section className="mt-8" aria-label={`Results for ${name}`}>
      <p className="sr-only" aria-live="polite">
        {done < total ? `Checking ${total} endings…` : "All endings checked."}
      </p>

      <HeroResult domain={heroDomain} result={heroResult} />

      <div className="-mx-3 mt-8">
        <ResultGrid rows={rows} onOpen={onOpen} />
        {rows.length === 0 && (
          <p className="mt-4 rounded-card border border-dashed border-line px-4 py-8 text-center text-sm text-faint">Nothing here yet.</p>
        )}
      </div>

      {allEndings !== null && (
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={onShowAll}
            className="h-10 whitespace-nowrap rounded-ctl border border-line px-5 text-sm text-muted transition-colors hover:border-line-strong hover:text-fg"
          >
            Check all {allEndings} endings
          </button>
        </div>
      )}
    </section>
  );
}
