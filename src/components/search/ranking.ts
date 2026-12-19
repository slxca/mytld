import type { DomainResult } from "@/lib/domain";
import type { GridRow } from "./result-grid";

const uniq = <T>(items: T[]) => [...new Set(items)];

/**
 * Endings to check, in priority order: the typed one, `.com`, the visitor's country, then the
 * most popular ones. `extended` appends every remaining ending.
 */
export function buildTldList({
  typedTld,
  geoTld,
  topTlds,
  extendedTlds,
  extended,
}: {
  typedTld: string | null;
  geoTld: string | null;
  topTlds: readonly string[];
  extendedTlds: readonly string[];
  extended: boolean;
}): string[] {
  const base = uniq([...(typedTld ? [typedTld] : []), "com", ...(geoTld ? [geoTld] : []), ...topTlds]);
  return extended ? uniq([...base, ...extendedTlds]) : base;
}

/** One row per ending: typed ending first, then the visitor's country, then list order. */
export function rankRows({
  name,
  tlds,
  results,
  typedTld,
  geoTld,
}: {
  name: string;
  tlds: readonly string[];
  results: ReadonlyMap<string, DomainResult>;
  typedTld: string | null;
  geoTld: string | null;
}): GridRow[] {
  if (!name) return [];
  const rank = (tld: string) => (tld === typedTld ? 0 : tld === geoTld ? 1 : 2);
  return tlds
    .map((tld, index) => {
      const domain = `${name}.${tld}`;
      return { domain, tld, result: results.get(domain), rank: rank(tld), index };
    })
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map(({ domain, tld, result }) => ({ domain, tld, result }));
}

/**
 * The domain shown large on top: the typed ending, otherwise the first ending (in ranked order)
 * that is still being checked or is available. Falls back to `.com` when all are taken.
 */
export function pickHeroDomain({ name, typedTld, rows }: { name: string; typedTld: string | null; rows: readonly GridRow[] }): string {
  if (!name) return "";
  if (typedTld) return `${name}.${typedTld}`;
  for (const row of rows) if (!row.result || row.result.status === "available") return row.domain;
  return `${name}.com`;
}
