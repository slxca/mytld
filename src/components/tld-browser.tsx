"use client";

import { useDeferredValue, useMemo, useRef, useState } from "react";
import type { FavoriteItem } from "@/lib/favorites";
import { ALL_TLDS, TOP_TLDS } from "@/lib/tlds";
import { useFavorites } from "./use-favorites";

type Kind = "all" | "generic" | "country";
type Length = "any" | "short" | "mid" | "long";
type Sort = "az" | "popular" | "length";

const POPULAR = new Set<string>(TOP_TLDS);
const isCountry = (t: string) => t.length === 2;

const LENGTHS: Record<Length, { label: string; test: (t: string) => boolean }> = {
  any: { label: "Any", test: () => true },
  short: { label: "≤ 3", test: (t) => t.length <= 3 },
  mid: { label: "4–6", test: (t) => t.length >= 4 && t.length <= 6 },
  long: { label: "7+", test: (t) => t.length >= 7 },
};

const POPULAR_INDEX = new Map(ALL_TLDS.map((t, i) => [t, i]));

export function TldBrowser({ authed, initialFavorites }: { authed: boolean; initialFavorites: FavoriteItem[] }) {
  const fav = useFavorites(authed, initialFavorites);
  const pinned = useMemo(() => new Set(fav.tlds), [fav.tlds]);

  const [q, setQ] = useState("");
  const [kind, setKind] = useState<Kind>("all");
  const [length, setLength] = useState<Length>("any");
  const [sort, setSort] = useState<Sort>("az");
  const [onlyPinned, setOnlyPinned] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dq = useDeferredValue(q.trim().toLowerCase().replace(/^\./, ""));

  const list = useMemo(() => {
    const out = ALL_TLDS.filter((t) => {
      if (dq && !t.includes(dq)) return false;
      if (kind === "country" && !isCountry(t)) return false;
      if (kind === "generic" && isCountry(t)) return false;
      if (!LENGTHS[length].test(t)) return false;
      if (onlyPinned && !pinned.has(t)) return false;
      return true;
    });
    const rank = (t: string) => (dq && t.startsWith(dq) ? 0 : 1); // prefix matches first
    if (sort === "popular") out.sort((a, b) => rank(a) - rank(b) || POPULAR_INDEX.get(a)! - POPULAR_INDEX.get(b)!);
    else if (sort === "length") out.sort((a, b) => rank(a) - rank(b) || a.length - b.length || a.localeCompare(b));
    else out.sort((a, b) => a.localeCompare(b));
    return out;
  }, [dq, kind, length, sort, onlyPinned, pinned]);

  // A–Z gets letter headings; other sorts are one flat grid.
  const groups = useMemo(() => {
    if (sort !== "az") return [["", list] as const];
    const map = new Map<string, string[]>();
    for (const t of list) {
      const k = t[0];
      (map.get(k) ?? map.set(k, []).get(k)!).push(t);
    }
    return [...map.entries()];
  }, [list, sort]);

  const filtered = Boolean(dq) || kind !== "all" || length !== "any" || onlyPinned;
  const reset = () => {
    setQ("");
    setKind("all");
    setLength("any");
    setOnlyPinned(false);
    inputRef.current?.focus();
  };

  return (
    <div>
      {/* filter */}
      <div className="sticky top-14 z-30 -mx-5 bg-bg/90 px-5 pb-3 pt-1 backdrop-blur-md">
        <div className="flex items-center gap-3 rounded-md border border-line bg-surface px-3.5 transition-colors focus-within:border-brand/60">
          <span className="font-mono text-faint">.</span>
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && q && setQ("")}
            placeholder="Filter endings, e.g. dev"
            aria-label="Filter endings"
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            className="h-12 min-w-0 flex-1 bg-transparent font-mono text-[15px] outline-none placeholder:text-faint"
          />
          <span className="shrink-0 font-mono text-xs text-faint" aria-live="polite">
            {list.length}/{ALL_TLDS.length}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
          <Segmented
            label="Type"
            value={kind}
            onChange={setKind}
            options={[
              ["all", "All"],
              ["generic", "Generic"],
              ["country", "Country"],
            ]}
          />
          <Segmented
            label="Length"
            value={length}
            onChange={setLength}
            options={(Object.keys(LENGTHS) as Length[]).map((k) => [k, LENGTHS[k].label] as const)}
          />
          <Segmented
            label="Sort"
            value={sort}
            onChange={setSort}
            options={[
              ["az", "A–Z"],
              ["popular", "Popular"],
              ["length", "Length"],
            ]}
          />
          <button
            type="button"
            onClick={() => setOnlyPinned((v) => !v)}
            aria-pressed={onlyPinned}
            className={`h-7 rounded border px-2.5 font-mono text-[11px] uppercase tracking-wider transition-colors ${
              onlyPinned ? "border-brand/50 bg-brand/10 text-brand" : "border-line text-faint hover:text-muted"
            }`}
          >
            Pinned{fav.tlds.length > 0 && ` · ${fav.tlds.length}`}
          </button>
          {filtered && (
            <button type="button" onClick={reset} className="text-xs text-faint underline decoration-line-strong underline-offset-4 hover:text-muted">
              Reset
            </button>
          )}
        </div>
        <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-faint">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1 w-1 rounded-full bg-faint" aria-hidden /> Popular: checked in every search
          </span>
          <span className="inline-flex items-center gap-1.5">
            <svg viewBox="0 0 16 16" className="h-3 w-3 text-brand" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden>
              <path d="M6 2h4l-.5 4 2.5 2.5H4L6.5 6 6 2Z" />
            </svg>
            Pinned: always checked and shown first. Click an ending to pin it.
          </span>
        </p>
      </div>

      {/* grid */}
      {list.length === 0 ? (
        <div className="mt-10 rounded-md border border-dashed border-line px-6 py-12 text-center">
          <p className="text-sm text-muted">
            {onlyPinned && !dq && kind === "all" && length === "any" ? "No pinned endings yet. Click any ending below to pin it." : "No endings match these filters."}
          </p>
          <button type="button" onClick={reset} className="mt-3 text-sm text-fg underline decoration-line-strong underline-offset-4 hover:decoration-brand">
            Clear filters
          </button>
        </div>
      ) : (
        <div className="mt-6 space-y-8">
          {groups.map(([letter, tlds]) => (
            <section key={letter || "all"}>
              {letter && (
                <h2 className="mb-2.5 flex items-baseline gap-2">
                  <span className="font-mono text-sm uppercase text-fg">{letter}</span>
                  <span className="font-mono text-[11px] text-faint">{tlds.length}</span>
                </h2>
              )}
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-1.5">
                {tlds.map((t) => (
                  <li key={t}>
                    <Tile tld={t} pinned={pinned.has(t)} onToggle={() => fav.toggle({ kind: "tld", value: t })} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function Tile({ tld, pinned, onToggle }: { tld: string; pinned: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={pinned}
      title={pinned ? `Unpin .${tld}` : `Pin .${tld} to the top of every search`}
      className={`group flex h-9 w-full items-center gap-1.5 rounded-[5px] border px-2.5 text-left transition-colors ${
        pinned ? "border-brand/50 bg-brand/[0.06] text-fg" : "border-line bg-surface text-muted hover:border-line-strong hover:bg-raised hover:text-fg"
      }`}
    >
      <span className="min-w-0 flex-1 truncate font-mono text-[13px]">.{tld}</span>
      {POPULAR.has(tld) && !pinned && <span className="h-1 w-1 shrink-0 rounded-full bg-faint" title="Popular, checked by default" aria-label="Popular" />}
      <svg
        viewBox="0 0 16 16"
        className={`h-3 w-3 shrink-0 ${pinned ? "text-brand" : "text-faint opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"}`}
        fill={pinned ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M6 2h4l-.5 4 2.5 2.5H4L6.5 6 6 2Z" />
        <path d="M8 8.5V14" strokeLinecap="round" />
      </svg>
    </button>
  );
}

function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: readonly (readonly [T, string])[];
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="eyebrow !text-faint">{label}</span>
      <div className="flex rounded border border-line p-0.5" role="group" aria-label={label}>
        {options.map(([v, text]) => (
          <button
            key={v}
            type="button"
            onClick={() => onChange(v)}
            aria-pressed={value === v}
            className={`rounded-[3px] px-2 py-0.5 font-mono text-[11px] tracking-wider transition-colors ${
              value === v ? "bg-raised text-fg" : "text-faint hover:text-muted"
            }`}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}
