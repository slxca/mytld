"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FavoriteItem } from "@/lib/favorites";
import { ALL_TLDS } from "@/lib/tlds";
import { SavedRow } from "./results";
import { useDomainStream } from "./use-domain-stream";
import { useFavorites } from "./use-favorites";

export function FavoritesDashboard({ authed, initialFavorites, embedded = false }: { authed: boolean; initialFavorites: FavoriteItem[]; embedded?: boolean }) {
  const fav = useFavorites(authed, initialFavorites);
  const stream = useDomainStream();
  const { check } = stream;

  useEffect(() => {
    if (fav.domains.length) check(fav.domains);
  }, [fav.domains, check]);

  const freeCount = fav.domains.filter((d) => stream.results.get(d)?.status === "available").length;

  return (
    <div>
      {!embedded && (
        <>
          <p className="eyebrow">Favorites</p>
          <h1 className="mt-4 font-display text-[40px] font-bold leading-[1.05] tracking-[-0.05em]">Your shortlist.</h1>
        </>
      )}
      <p className={`${embedded ? "" : "mt-3 "}text-[13px] text-faint`}>
        {fav.domains.length} saved · {fav.tlds.length} pinned
        {fav.domains.length > 0 && (
          <>
            {" "}· <span className="text-brand">{freeCount} available right now</span>
          </>
        )}
        {!authed && (
          <>
            {" "}·{" "}
            <Link href="/login?callbackUrl=/favorites" className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg">
              stored in this browser, sign in to sync
            </Link>
          </>
        )}
      </p>

      <section className={embedded ? "mt-6" : "mt-12"}>
        <p className="eyebrow">Saved domains</p>
        <div className="mt-3 overflow-hidden rounded-md border border-line bg-surface">
          {fav.domains.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-faint">
              Nothing saved yet. Star a domain in your{" "}
              <Link href="/" className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg">
                search results
              </Link>{" "}
              to keep an eye on it.
            </p>
          ) : (
            fav.domains.map((d) => (
              <SavedRow
                key={d}
                domain={d}
                result={stream.results.get(d)}
                href={`/?q=${encodeURIComponent(d.slice(0, d.indexOf(".")))}`}
                onRemove={() => fav.toggle({ kind: "domain", value: d })}
              />
            )))}
        </div>
      </section>

      <section className="mt-14">
        <p className="eyebrow">Pinned endings</p>
        <p className="mt-2 text-sm text-muted">Always checked and listed first, in every search.</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {fav.tlds.map((t) => (
            <span key={t} className="inline-flex h-8 items-center gap-1 rounded border border-line bg-surface pl-2.5 pr-1 font-mono text-sm">
              .{t}
              <button
                type="button"
                onClick={() => fav.toggle({ kind: "tld", value: t })}
                aria-label={`Unpin .${t}`}
                className="grid h-6 w-6 place-items-center rounded text-faint hover:bg-raised hover:text-fg"
              >
                ×
              </button>
            </span>
          ))}
          <TldPinner pinned={fav.tlds} onAdd={(t) => fav.toggle({ kind: "tld", value: t })} />
        </div>
      </section>
    </div>
  );
}

function TldPinner({ pinned, onAdd }: { pinned: string[]; onAdd: (tld: string) => void }) {
  const [value, setValue] = useState("");
  const q = value.trim().toLowerCase().replace(/^\./, "");
  const suggestions = useMemo(() => (q ? ALL_TLDS.filter((t) => t.startsWith(q) && !pinned.includes(t)).slice(0, 6) : []), [q, pinned]);
  const add = (t: string) => {
    onAdd(t);
    setValue("");
  };
  return (
    <form
      className="relative"
      onSubmit={(e) => {
        e.preventDefault();
        const t = suggestions[0] ?? (ALL_TLDS.includes(q) ? q : null);
        if (t && !pinned.includes(t)) add(t);
      }}
    >
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="+ pin .ending"
        aria-label="Pin an ending"
        className="h-8 w-36 rounded border border-dashed border-line-strong bg-transparent px-2.5 font-mono text-sm outline-none placeholder:text-faint focus:border-solid focus:border-brand/60"
      />
      {suggestions.length > 0 && (
        <div className="absolute left-0 top-9 z-10 w-36 overflow-hidden rounded border border-line bg-surface py-1 shadow-xl shadow-black/40">
          {suggestions.map((t) => (
            <button key={t} type="button" onClick={() => add(t)} className="block w-full px-2.5 py-1 text-left font-mono text-sm text-muted hover:bg-raised hover:text-fg">
              .{t}
            </button>
          ))}
        </div>
      )}
    </form>
  );
}
