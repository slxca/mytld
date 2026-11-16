"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

const KEY = "mytld:recent:v1";
const EVENT = "mytld:recent";
const MAX = 6;

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}
function getRaw() {
  try {
    return localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

/** Last few searched names, kept in this browser only. */
export function useRecent() {
  const raw = useSyncExternalStore(subscribe, getRaw, () => "[]");
  const items = useMemo<string[]>(() => {
    try {
      const v = JSON.parse(raw);
      return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, MAX) : [];
    } catch {
      return [];
    }
  }, [raw]);

  const write = (next: string[]) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
    window.dispatchEvent(new Event(EVENT));
  };

  const push = useCallback((name: string) => {
    const cur = JSON.parse(getRaw()) as string[];
    if (cur[0] === name) return;
    write([name, ...cur.filter((n) => n !== name)].slice(0, MAX));
  }, []);

  const clear = useCallback(() => write([]), []);

  return { items, push, clear };
}
