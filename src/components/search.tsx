"use client";

import { type ReactNode, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { parseQuery, tldOf } from "@/lib/domain";
import type { FavoriteItem } from "@/lib/favorites";
import { EXTENDED_TLDS, TOP_TLDS } from "@/lib/tlds";
import { ResultSections, type Row, SavedRow } from "./results";
import { HOME_EVENT } from "./logo";
import { useDomainStream } from "./use-domain-stream";
import { useFavorites } from "./use-favorites";
import { useRecent } from "./use-recent";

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
  hero,
  idle,
}: {
  authed: boolean;
  initialFavorites: FavoriteItem[];
  initialQuery: string;
  /** Shown above the search box until the first search. */
  hero?: ReactNode;
  /** Shown below the search box while nothing is being searched. */
  idle?: ReactNode;
}) {
  const [input, setInput] = useState(initialQuery);
  const [submitted, setSubmitted] = useState(initialQuery);
  const debounced = useDebounced(input, 220);
  const query = submitted === input ? submitted : debounced; // Enter skips the debounce
  const parsed = useMemo(() => parseQuery(query), [query]);
  const name = parsed?.name ?? "";
  const typedTld = parsed?.tld ?? null;

  const [expanded, setExpanded] = useState(false);
  const [filter, setFilter] = useState("");
  const deferredFilter = useDeferredValue(filter);

  const fav = useFavorites(authed, initialFavorites);
  const recent = useRecent();
  const stream = useDomainStream();
  const saved = useDomainStream();

  /* ── keyboard: "/" focuses, Esc clears ── */
  const inputRef = useRef<HTMLInputElement>(null);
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
      setExpanded(false);
      setFilter("");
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
    const base = uniq([...(typedTld ? [typedTld] : []), ...fav.tlds, ...TOP_TLDS]);
    return expanded ? uniq([...base, ...EXTENDED_TLDS]) : base;
  }, [typedTld, fav.tlds, expanded]);

  const { reset, check } = stream;
  const lastName = useRef("");
  useEffect(() => {
    if (lastName.current !== name) {
      lastName.current = name;
      reset();
      setFilter("");
    }
    if (name) check(tlds.map((t) => `${name}.${t}`));
  }, [name, tlds, reset, check]);

  // Remember names the user settled on (not every keystroke).
  const { push } = recent;
  useEffect(() => {
    if (!name) return;
    const t = setTimeout(() => push(name), 1200);
    return () => clearTimeout(t);
  }, [name, push]);

  // Shareable URL without a navigation.
  useEffect(() => {
    const url = name ? `/?q=${encodeURIComponent(query.trim())}` : "/";
    if (location.pathname + location.search !== url) history.replaceState(null, "", url);
  }, [name, query]);

  // Saved domains for other names are checked too.
  const otherSaved = useMemo(() => fav.domains.filter((d) => !name || !d.startsWith(name + ".")), [fav.domains, name]);
  const { check: checkSaved } = saved;
  useEffect(() => {
    if (otherSaved.length) checkSaved(otherSaved);
  }, [otherSaved, checkSaved]);

  /* ── counts ── */
  let done = 0;
  let free = 0;
  for (const t of tlds) {
    const r = stream.results.get(`${name}.${t}`);
    if (!r) continue;
    done++;
    if (r.status === "available") free++;
  }
  const total = name ? tlds.length : 0;

  /* ── rows: pinned/typed first, then popularity order; sections group by status ── */
  const rows = useMemo<Row[]>(() => {
    if (!name) return [];
    const favTlds = new Set(fav.tlds);
    const favDomains = new Set(fav.domains);
    const rank = (domain: string, tld: string) => (favDomains.has(domain) ? 0 : tld === typedTld ? 1 : favTlds.has(tld) ? 2 : 3);
    const f = deferredFilter.trim().toLowerCase().replace(/^\./, "");
    const out: (Row & { r: number; i: number })[] = [];
    tlds.forEach((tld, i) => {
      if (f && !tld.includes(f)) return;
      const domain = `${name}.${tld}`;
      const r = rank(domain, tld);
      out.push({ domain, tld, result: stream.results.get(domain), pinned: r === 0 || r === 2, r, i });
    });
    return out.sort((a, b) => a.r - b.r || a.i - b.i);
  }, [name, tlds, stream.results, fav.tlds, fav.domains, typedTld, deferredFilter]);

  const savedRows = useMemo<Row[]>(
    () => otherSaved.map((domain) => ({ domain, tld: tldOf(domain), result: saved.results.get(domain), pinned: false })),
    [otherSaved, saved.results],
  );

  const searching = Boolean(name);

  return (
    <div>
      {!searching && hero}

      {/* ── search box ── */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(input);
        }}
        role="search"
        className={`group relative flex items-center gap-3 rounded-md border bg-surface px-4 transition-colors focus-within:border-brand/60 ${
          searching ? "border-line-strong" : "border-line"
        }`}
      >
        <svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0 text-faint" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
          <circle cx="9" cy="9" r="6" />
          <path d="m13.5 13.5 3.5 3.5" />
        </svg>
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape" && input) {
              e.preventDefault();
              run("");
            }
          }}
          placeholder="Search a name…"
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          aria-label="Domain name"
          className="h-16 min-w-0 flex-1 bg-transparent font-display text-2xl font-medium tracking-[-0.02em] text-fg outline-none placeholder:text-faint/70"
        />
        {input ? (
          <button type="button" onClick={() => run("")} aria-label="Clear" className="rounded p-1 text-faint transition-colors hover:text-fg">
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        ) : (
          <span className="kbd hidden sm:inline-grid">/</span>
        )}
        {searching && (
          <span
            className="absolute inset-x-0 -bottom-px h-px origin-left bg-brand transition-[transform,opacity] duration-300"
            style={{ transform: `scaleX(${total ? done / total : 0})`, opacity: done < total ? 1 : 0 }}
          />
        )}
      </form>

      {input.trim() && !parsed && <p className="mt-3 text-sm text-rose-300/80">Letters, digits and hyphens only, up to 63 characters.</p>}
      {stream.error && <p className="mt-3 text-sm text-rose-300/80">{stream.error}</p>}

      {/* ── idle: recent searches ── */}
      {!searching && (
        <div className="mt-3 flex flex-wrap items-center gap-x-1 gap-y-1 text-[13px] text-faint">
          {recent.items.length ? (
            <>
              <span className="mr-1">Recent:</span>
              {recent.items.map((n, i) => (
                <span key={n}>
                  <button type="button" onClick={() => run(n)} className="font-mono text-muted underline decoration-line-strong underline-offset-4 hover:text-fg hover:decoration-brand">
                    {n}
                  </button>
                  {i < recent.items.length - 1 && <span className="ml-1">·</span>}
                </span>
              ))}
              <button type="button" onClick={recent.clear} className="ml-2 text-faint/70 hover:text-muted">
                clear
              </button>
            </>
          ) : (
            <>
              Example:{" "}
              <button type="button" onClick={() => run("nordlicht")} className="font-mono text-muted underline decoration-line-strong underline-offset-4 hover:text-fg hover:decoration-brand">
                nordlicht
              </button>
              <span>— press Enter. Answers appear as registries confirm them.</span>
            </>
          )}
        </div>
      )}

      {/* ── results ── */}
      {searching && (
        <section className="mt-10" aria-live="polite">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <div className="min-w-0">
              <h2 className="break-all font-mono text-[32px] font-semibold leading-tight tracking-[-0.02em]">
                {name}
                <span className="text-brand">.</span>
              </h2>
              <p className="mt-1.5 text-[13px] text-faint">
                <span className={free ? "text-brand" : undefined}>{free} available</span> · {done}/{total} endings checked
              </p>
            </div>
            <div className="flex items-center gap-2 pb-1">
              {expanded ? (
                <input
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  placeholder="filter .tld"
                  aria-label="Filter endings"
                  className="h-8 w-32 rounded border border-line bg-transparent px-2.5 font-mono text-[13px] outline-none placeholder:text-faint focus:border-line-strong"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setExpanded(true)}
                  className="h-8 rounded border border-line px-3 text-[13px] text-muted transition-colors hover:border-line-strong hover:text-fg"
                >
                  Check all {new Set([...tlds, ...EXTENDED_TLDS]).size} endings
                </button>
              )}
            </div>
          </div>

          <div className="mt-7">
            <ResultSections rows={rows} isFav={fav.has} onToggle={fav.toggle} />
            {rows.length === 0 && <p className="rounded-md border border-dashed border-line px-4 py-8 text-center text-sm text-faint">No ending matches “{filter}”.</p>}
          </div>
        </section>
      )}

      {savedRows.length > 0 && (
        <section className="mt-14">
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

      {!searching && idle}
    </div>
  );
}
