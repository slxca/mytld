"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { parseQuery } from "@/lib/domain";
import { ALL_TLDS, EXTENDED_TLDS, TOP_TLDS } from "@/lib/tlds";
import { HOME_EVENT } from "./logo";
import { DomainSheet } from "./search/domain-sheet";
import { buildTldList, pickHeroDomain, rankRows } from "./search/ranking";
import { SearchBox } from "./search/search-box";
import { SearchResults } from "./search/search-results";
import { useDebounced } from "./search/use-debounced";
import { useDomainStream } from "./use-domain-stream";

/**
 * The home page search: owns the query, streams results for it and lays out
 * hero → search box → results. The hero collapses once a search starts.
 */
export function Search({
  initialQuery,
  geoTld = null,
  hero,
}: {
  initialQuery: string;
  /** ccTLD of the visitor's country (from a geo header or Accept-Language), ranked right after the typed one. */
  geoTld?: string | null;
  /** Shown above the search box until the first search. */
  hero?: ReactNode;
}) {
  const [input, setInput] = useState(initialQuery);
  const [submitted, setSubmitted] = useState(initialQuery);
  const [extended, setExtended] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  const debounced = useDebounced(input, 220);
  const query = submitted === input ? submitted : debounced; // Enter skips the debounce
  const parsed = useMemo(() => parseQuery(query), [query]);
  const name = parsed?.name ?? "";
  const typedTld = parsed?.tld ?? null;
  const searching = Boolean(name);

  const stream = useDomainStream();
  const { reset, check } = stream;
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Focus on load; the logo resets the page to its landing state.
  useEffect(() => {
    if (!location.hash) inputRef.current?.focus({ preventScroll: true });
    const onHome = () => {
      setInput("");
      setSubmitted("");
      setExtended(false);
      inputRef.current?.focus({ preventScroll: true });
    };
    window.addEventListener(HOME_EVENT, onHome);
    return () => window.removeEventListener(HOME_EVENT, onHome);
  }, []);

  const tlds = useMemo(
    () => buildTldList({ typedTld, geoTld, topTlds: TOP_TLDS, extendedTlds: EXTENDED_TLDS, extended }),
    [typedTld, geoTld, extended],
  );

  // A new name starts a fresh stream; more endings for the same name only add to it.
  const lastName = useRef("");
  useEffect(() => {
    if (lastName.current !== name) {
      lastName.current = name;
      reset();
    }
    if (name) check(tlds.map((t) => `${name}.${t}`));
  }, [name, tlds, reset, check]);

  // Shareable URL without a navigation.
  useEffect(() => {
    const url = name ? `/?q=${encodeURIComponent(query.trim())}` : "/";
    if (location.pathname + location.search !== url) history.replaceState(null, "", url);
  }, [name, query]);

  const ordered = useMemo(
    () => rankRows({ name, tlds, results: stream.results, typedTld, geoTld }),
    [name, tlds, stream.results, typedTld, geoTld],
  );
  const heroDomain = useMemo(() => pickHeroDomain({ name, typedTld, rows: ordered }), [name, typedTld, ordered]);
  const rows = useMemo(() => ordered.filter((row) => row.domain !== heroDomain), [ordered, heroDomain]);

  const done = ordered.filter((row) => row.result).length;
  const total = ordered.length;
  const closeSheet = useCallback(() => setOpen(null), []);

  return (
    <div className={`flex flex-col transition-[min-height] duration-500 ease-snappy ${searching ? "min-h-0" : "min-h-[calc(100svh-17rem)] justify-center"}`}>
      <div
        aria-hidden={searching}
        className={`grid transition-[grid-template-rows,opacity] duration-500 ease-snappy ${searching ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100"}`}
      >
        <div className="overflow-hidden">
          <div className="mx-auto w-full max-w-[960px]">{hero}</div>
        </div>
      </div>

      <SearchBox
        inputRef={inputRef}
        value={input}
        onChange={setInput}
        onSubmit={() => setSubmitted(input)}
        onClear={() => {
          setInput("");
          setSubmitted("");
          inputRef.current?.focus();
        }}
        compact={searching}
        progress={searching ? (total ? done / total : 0) : null}
      />

      {input.trim() && !parsed && <p className="mt-3 text-sm text-danger/80">Letters, digits and hyphens only, up to 63 characters.</p>}
      {stream.error && <p className="mt-3 text-sm text-danger/80">{stream.error}</p>}

      {searching && (
        <SearchResults
          name={name}
          heroDomain={heroDomain}
          heroResult={stream.results.get(heroDomain)}
          rows={rows}
          done={done}
          total={total}
          allEndings={extended ? null : ALL_TLDS.length}
          onShowAll={() => setExtended(true)}
          onOpen={setOpen}
        />
      )}

      {open && <DomainSheet key={open} domain={open} result={stream.results.get(open)} onClose={closeSheet} />}
    </div>
  );
}
