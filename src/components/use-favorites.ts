"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { addFavorite, removeFavorite, syncFavorites } from "@/app/actions";
import { toast } from "@/components/ui/toast";
import { type FavoriteItem, favKey, normalizeFavorite } from "@/lib/favorites";

const LS_KEY = "mytld:favorites:v1";
const LOCAL_EVENT = "mytld:favorites";

/* ── localStorage as an external store (SSR-safe, syncs across tabs) ── */
function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(LOCAL_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(LOCAL_EVENT, cb);
  };
}
function getRaw(): string {
  try {
    return localStorage.getItem(LS_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}
function parse(raw: string): FavoriteItem[] {
  try {
    return (JSON.parse(raw) as unknown[]).map(normalizeFavorite).filter((f): f is FavoriteItem => f !== null);
  } catch {
    return [];
  }
}
function writeLocal(items: FavoriteItem[]) {
  try {
    if (items.length) localStorage.setItem(LS_KEY, JSON.stringify(items));
    else localStorage.removeItem(LS_KEY);
  } catch {}
  window.dispatchEvent(new Event(LOCAL_EVENT));
}

/**
 * Guest: favorites live in localStorage.
 * Signed in: Postgres via server actions (optimistic). On the first load after sign-in,
 * guest favorites are merged into the account and localStorage is cleared.
 */
export function useFavorites(authed: boolean, initial: FavoriteItem[]) {
  const localRaw = useSyncExternalStore(subscribe, getRaw, () => "[]");
  const localItems = useMemo(() => parse(localRaw), [localRaw]);
  const [serverItems, setServerItems] = useState<FavoriteItem[]>(initial);
  const synced = useRef(false);

  useEffect(() => {
    if (!authed || synced.current) return;
    synced.current = true;
    const local = parse(getRaw());
    if (!local.length) return;
    syncFavorites(local)
      .then((merged) => {
        setServerItems(merged);
        writeLocal([]);
      })
      .catch(() => {});
  }, [authed]);

  const items = authed ? serverItems : localItems;
  const keys = useMemo(() => new Set(items.map(favKey)), [items]);
  const has = useCallback((f: FavoriteItem) => keys.has(favKey(f)), [keys]);

  const toggle = useCallback(
    (f: FavoriteItem) => {
      const k = favKey(f);
      const exists = keys.has(k);
      const apply = (list: FavoriteItem[], add: boolean) =>
        add ? (list.some((x) => favKey(x) === k) ? list : [...list, f]) : list.filter((x) => favKey(x) !== k);

      if (!authed) {
        // Read fresh: rapid toggles must not race on a stale render snapshot.
        const fresh = parse(getRaw());
        return writeLocal(apply(fresh, !fresh.some((x) => favKey(x) === k)));
      }

      setServerItems((cur) => apply(cur, !exists));
      const revert = () => setServerItems((cur) => apply(cur, exists));

      (exists ? removeFavorite(f) : addFavorite(f))
        .then((r) => {
          if (r === "limit") {
            revert();
            toast.error("Favorites limit reached", "Remove a few favorites before adding more.");
          }
        })
        .catch(() => {
          revert();
          toast.error("Couldn't update favorites", "Please try again.");
        });
    },
    [authed, keys],
  );

  const tlds = useMemo(() => items.filter((f) => f.kind === "tld").map((f) => f.value), [items]);
  const domains = useMemo(() => items.filter((f) => f.kind === "domain").map((f) => f.value), [items]);

  return { items, tlds, domains, has, toggle };
}
