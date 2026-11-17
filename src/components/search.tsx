"use client";

import { type ReactNode, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { parseQuery, tldOf } from "@/lib/domain";
import type { FavoriteItem } from "@/lib/favorites";
import { EXTENDED_TLDS, TOP_TLDS } from "@/lib/tlds";
import { type Row, SavedRow } from "./results";
import { DomainSheet } from "./search/domain-sheet";
import { BULK_MAX, BulkResults, parseBulk } from "./bulk-search";
import { ModeSwitch, type SearchMode } from "./search/mode-switch";
import { HeroResult } from "./search/hero-result";
import { type Filter, type GridRow, ResultGrid, StatusChips, statusOf } from "./search/result-grid";
import { useGeoRanking } from "./dashboard/settings-form";
import { HOME_EVENT } from "./logo";
import { useDomainStream } from "./use-domain-stream";
import { useFavorites } from "./use-favorites";

const uniq = <T,>(a: T[]) => [...new Set(a)];

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function Search({
  authed,
  initialFavorites,
  initialQuery,
  initialMode = "search",
  geoTld: detectedGeoTld,
  hero,
  idle,
}: {
  authed: boolean;
  initialFavorites: FavoriteItem[];
  initialQuery: string;
  initialMode?: SearchMode;
  /** ccTLD of the visitor's country (from Accept-Language / geo header), ranked right after the typed one. */
  geoTld?: string | null;
  /** Shown above the search box until the first search. */
  hero?: ReactNode;
  /** Shown below the search box while nothing is being searched. */
  idle?: ReactNode;
}) {
  const [mode, setMode] = useState<SearchMode>(initialMode);
  const [input, setInput] = useState(initialQuery);
  const [bulkText, setBulkText] = useState("");
  const [bulkDomains, setBulkDomains] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(initialQuery);
  const debounced = useDebounced(input, 220);
  const query = submitted === input ? submitted : debounced; // Enter skips the debounce
  const parsed = useMemo(() => (mode === "search" ? parseQuery(query) : null), [mode, query]);
  const bulk = useMemo(() => parseBulk(bulkText), [bulkText]);
  const bulkTooMany = bulk.domains.length > BULK_MAX;
  const name = parsed?.name ?? "";
  const typedTld = parsed?.tld ?? null;

  const [expanded, setExpanded] = useState(false);
  const [filter, setFilter] = useState("");
  const [status, setStatus] = useState<Filter>("all");
  const [open, setOpen] = useState<string | null>(null);
  const [geoOn] = useGeoRanking();
  const geoTld = geoOn ? detectedGeoTld : null;
  const deferredFilter = useDeferredValue(filter);

  const fav = useFavorites(authed, initialFavorites);
  const stream = useDomainStream();
  const saved = useDomainStream();

  /* ── keyboard: "/" focuses, Esc clears ── */
  const inputRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!location.hash) inputRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && !t.isContentEditable) {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    // Logo click on the home page: back to the empty landing state.
    const onHome = () => {
      setInput("");
      setSubmitted("");
      setMode("search");
      setBulkDomains([]);
      setExpanded(false);
      setFilter("");
      setStatus("all");
      inputRef.current?.focus({ preventScroll: true });
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(HOME_EVENT, onHome);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(HOME_EVENT, onHome);
    };
  }, []);

  const run = (value: string) => {
    setInput(value);
    setSubmitted(value);
    inputRef.current?.focus();
  };

  /* ── which TLDs to check, in priority order ── */
  const tlds = useMemo(() => {
    const base = uniq([...(typedTld ? [typedTld] : []), "com", ...fav.tlds, ...(geoTld ? [geoTld] : []), ...TOP_TLDS]);
    return expanded ? uniq([...base, ...EXTENDED_TLDS]) : base;
  }, [typedTld, geoTld, fav.tlds, expanded]);

  const { reset, check } = stream;
  const lastName = useRef("");
  useEffect(() => {
    if (lastName.current !== name) {
      lastName.current = name;
      reset();
      setFilter("");
      setStatus("all");
    }
    if (name) check(tlds.map((t) => `${name}.${t}`));
  }, [name, tlds, reset, check]);

  // Shareable URL without a navigation.
  useEffect(() => {
    const url = mode === "bulk" ? "/?mode=bulk" : name ? `/?q=${encodeURIComponent(query.trim())}` : "/";
    if (location.pathname + location.search !== url) history.replaceState(null, "", url);
  }, [mode, name, query]);

  const switchMode = (next: SearchMode) => {
    if (next === mode) return;
    setMode(next);
    // Every switch starts with an empty box and no results.
    setInput("");
    setSubmitted("");
    setBulkText("");
    setBulkDomains([]);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const runBulk = () => {
    if (!bulk.domains.length || bulkTooMany) return;
    setBulkDomains([...bulk.domains]);
  };

  // Saved domains for other names are checked too.
  const otherSaved = useMemo(() => fav.domains.filter((d) => !name || !d.startsWith(name + ".")), [fav.domains, name]);
  const { check: checkSaved } = saved;
  useEffect(() => {
    if (otherSaved.length) checkSaved(otherSaved);
  }, [otherSaved, checkSaved]);

  /* ── hero: the typed ending, else .com ── */
  const heroDomain = name ? `${name}.${typedTld ?? "com"}` : "";

  /* ── rows: saved → typed → pinned endings → geo → popularity; filtered by status chip and text ── */
  const ordered = useMemo<GridRow[]>(() => {
    if (!name) return [];
    const favTlds = new Set(fav.tlds);
    const favDomains = new Set(fav.domains);
    const rank = (domain: string, tld: string) =>
      favDomains.has(domain) ? 0 : tld === typedTld ? 1 : favTlds.has(tld) ? 2 : tld === geoTld ? 3 : 4;
    return tlds
      .map((tld, i) => {
        const domain = `${name}.${tld}`;
        return { domain, tld, result: stream.results.get(domain), r: rank(domain, tld), i };
      })
      .sort((a, b) => a.r - b.r || a.i - b.i);
  }, [name, tlds, stream.results, fav.tlds, fav.domains, typedTld, geoTld]);

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: 0, available: 0, taken: 0, unknown: 0, saved: 0 };
    for (const row of ordered) {
      if (row.domain === heroDomain) continue;
      c.all++;
      const st = statusOf(row.result);
      if (st !== "pending") c[st]++;
      if (fav.domains.includes(row.domain)) c.saved++;
    }
    return c;
  }, [ordered, heroDomain, fav.domains]);

  const done = ordered.filter((r) => r.result).length;
  const total = ordered.length;

  const rows = useMemo<GridRow[]>(() => {
    const f = deferredFilter.trim().toLowerCase().replace(/^\./, "");
    return ordered.filter((row) => {
      if (row.domain === heroDomain) return false;
      if (f && !row.tld.includes(f)) return false;
      if (status === "all") return true;
      if (status === "saved") return fav.domains.includes(row.domain);
      return statusOf(row.result) === status;
    });
  }, [ordered, heroDomain, deferredFilter, status, fav.domains]);

  const isSaved = (domain: string) => fav.has({ kind: "domain", value: domain });

  const savedRows = useMemo<Row[]>(
    () => otherSaved.map((domain) => ({ domain, tld: tldOf(domain), result: saved.results.get(domain), pinned: false })),
    [otherSaved, saved.results],
  );

  const searching = Boolean(name);
  const closeSheet = useCallback(() => setOpen(null), []);

  return (
    <div>
      {!searching && !(mode === "bulk" && bulkDomains.length) && <div className="mx-auto max-w-[720px]">{hero}</div>}

      {/* ── search box ── */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (mode === "bulk") runBulk();
          else setSubmitted(input);
        }}
        role="search"
        className={`group relative rounded-card border-2 bg-surface transition-colors focus-within:border-brand ${
          searching || (mode === "bulk" && bulkDomains.length) ? "border-line-strong" : "mx-auto max-w-[720px] border-line-strong"
        }`}
      >
        <div className="flex items-start gap-3 px-4">
          {/* One textarea for both modes: one line in Search, grows into a list in Bulk. */}
          <textarea
            ref={inputRef}
            rows={1}
            value={mode === "bulk" ? bulkText : input}
            onChange={(e) => (mode === "bulk" ? setBulkText(e.target.value) : setInput(e.target.value.replace(/\n/g, "")))}
            onKeyDown={(e) => {
              if (mode === "bulk") {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  runBulk();
                }
                return;
              }
              if (e.key === "Enter") {
                e.preventDefault();
                setSubmitted(input);
              }
              if (e.key === "ArrowDown" && searching) {
                const first = document.querySelector<HTMLElement>('[data-result-grid] [data-idx="0"]');
                if (first) {
                  e.preventDefault();
                  first.focus();
                }
              }
              if (e.key === "Escape" && input) {
                e.preventDefault();
                run("");
              }
            }}
            placeholder={mode === "bulk" ? "Paste domains or names, one per line…\nnordlicht.de\nwickedfast.io\nbrightnook" : "Start typing here…"}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            aria-label={mode === "bulk" ? "Domains to check, one per line" : "Domain name"}
            className={`block min-w-0 flex-1 resize-none bg-transparent text-fg outline-none transition-[height,padding,font-size] duration-300 ease-snappy placeholder:text-faint ${
              mode === "bulk"
                ? "h-44 py-3.5 font-mono text-[14px] leading-6"
                : "no-scrollbar h-14 overflow-hidden whitespace-nowrap py-[15px] font-display text-xl font-medium leading-[26px] tracking-[-0.02em]"
            }`}
          />
          {mode === "search" && input && (
            <button type="button" onClick={() => run("")} aria-label="Clear" className="mt-4 rounded p-1 text-faint transition-colors hover:text-fg">
              <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
                <path d="M4 4l8 8M12 4l-8 8" />
              </svg>
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 px-3 pb-3">
          <div className="flex min-w-0 items-center gap-3">
            <ModeSwitch value={mode} onChange={switchMode} />
            {mode === "bulk" && (
              <span className={`hidden truncate text-[12px] sm:inline ${bulkTooMany ? "text-danger" : "text-faint"}`}>
                {bulk.domains.length} / {BULK_MAX}
                {bulk.invalid.length > 0 && <span className="text-warn"> · {bulk.invalid.length} invalid</span>}
                <span className="ml-2 hidden md:inline">
                  <span className="kbd">⌘↵</span>
                </span>
              </span>
            )}
          </div>
          <button
            type="submit"
            aria-label={mode === "bulk" ? "Check all" : "Search"}
            disabled={mode === "bulk" && (!bulk.domains.length || bulkTooMany)}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-ctl bg-brand text-brand-ink transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" />
            </svg>
          </button>
        </div>

        {searching && (
          <span
            className="absolute inset-x-3 -bottom-0.5 h-0.5 origin-left rounded-full bg-brand transition-[transform,opacity] duration-300"
            style={{ transform: `scaleX(${total ? done / total : 0})`, opacity: done < total ? 1 : 0 }}
          />
        )}
      </form>

      {mode === "bulk" && <BulkResults domains={bulkDomains} fav={fav} />}

      {mode === "search" && input.trim() && !parsed && <p className="mt-3 text-sm text-danger/80">Letters, digits and hyphens only, up to 63 characters.</p>}
      {stream.error && <p className="mt-3 text-sm text-danger/80">{stream.error}</p>}

      {/* ── results ── */}
      {searching && (
        <section className="mt-8" aria-label={`Results for ${name}`}>
          <p className="sr-only" aria-live="polite">
            {done < total ? `Checking ${total} endings…` : `${counts.available} available, ${counts.taken} taken${counts.unknown ? `, ${counts.unknown} unverified` : ""}.`}
          </p>
          <HeroResult domain={heroDomain} result={stream.results.get(heroDomain)} saved={isSaved(heroDomain)} onToggle={fav.toggle} onOpen={setOpen} />

          <div className="sticky top-14 z-20 -mx-5 mt-8 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line bg-bg/90 px-5 py-2.5 backdrop-blur-md">
            <div className="flex min-w-0 items-center gap-3">
              <span className="whitespace-nowrap font-mono text-[11px] tabular-nums text-faint">
                {done}/{total}
              </span>
              <span className="hidden h-1 w-16 overflow-hidden rounded-full bg-line sm:block" aria-hidden>
                <span className="block h-full origin-left bg-brand transition-transform duration-300" style={{ transform: `scaleX(${total ? done / total : 0})` }} />
              </span>
              <StatusChips counts={counts} value={status} onChange={setStatus} />
            </div>
            <div className="flex items-center gap-2">
              {expanded ? (
                <input
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  placeholder="filter .tld"
                  aria-label="Filter endings"
                  className="h-7 w-32 rounded-ctl border border-line bg-transparent px-2.5 font-mono text-[12px] outline-none placeholder:text-faint focus:border-line-strong"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setExpanded(true)}
                  className="h-7 whitespace-nowrap rounded-ctl border border-line px-2.5 text-xs text-muted transition-colors hover:border-line-strong hover:text-fg"
                >
                  All {new Set([...tlds, ...EXTENDED_TLDS]).size} endings
                </button>
              )}
            </div>
          </div>

          <div className="-mx-3 mt-3">
            <ResultGrid rows={rows} isSaved={isSaved} onToggle={fav.toggle} onOpen={setOpen} />
            {rows.length === 0 && (
              <p className="mt-4 rounded-card border border-dashed border-line px-4 py-8 text-center text-sm text-faint">
                {filter ? <>No ending matches “{filter}”.</> : "Nothing here yet."}
              </p>
            )}
            <p className="mt-4 hidden text-[12px] text-faint lg:block">
              <span className="kbd">←↑↓→</span> move · <span className="kbd">↵</span> details · <span className="kbd">F</span> save · <span className="kbd">C</span> copy · <span className="kbd">/</span> search
            </p>
          </div>
        </section>
      )}

      {savedRows.length > 0 && (
        <section className={`mt-14 ${searching ? "" : "mx-auto max-w-[720px]"}`}>
          <p className="eyebrow">Saved</p>
          <div className="mt-3 overflow-hidden rounded-md border border-line bg-surface">
            {savedRows.map((row) => (
              <SavedRow
                key={row.domain}
                domain={row.domain}
                result={row.result}
                href={`/?q=${encodeURIComponent(row.domain.slice(0, row.domain.indexOf(".")))}`}
                onRemove={() => fav.toggle({ kind: "domain", value: row.domain })}
              />
            ))}
          </div>
        </section>
      )}

      {!searching && !(mode === "bulk" && bulkDomains.length) && <div className="mx-auto max-w-[720px]">{idle}</div>}

      {open && (
        <DomainSheet
          key={open}
          domain={open}
          result={stream.results.get(open) ?? saved.results.get(open)}
          saved={isSaved(open)}
          onToggle={fav.toggle}
          onClose={closeSheet}
        />
      )}
    </div>
  );
}
