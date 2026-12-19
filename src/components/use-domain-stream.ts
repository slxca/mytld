"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DomainResult } from "@/lib/domain";

/**
 * Streams results from /api/check. Incoming events are buffered in a Map ref and
 * committed to React at most once per animation frame — 600 events never cause 600 renders.
 */
export function useDomainStream() {
  const results = useRef(new Map<string, DomainResult>());
  const [snapshot, setSnapshot] = useState<ReadonlyMap<string, DomainResult>>(() => new Map());
  const [inFlight, setInFlight] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const controllers = useRef(new Set<AbortController>());
  const frame = useRef<number | null>(null);
  const requested = useRef(new Set<string>());

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Commit on the next frame — or after 100 ms if rAF is throttled (background tab).
  const scheduleFlush = useCallback(() => {
    if (frame.current !== null) return;
    const flush = () => {
      if (frame.current === null) return;
      cancelAnimationFrame(frame.current);
      if (timer.current) clearTimeout(timer.current);
      frame.current = null;
      timer.current = null;
      setSnapshot(new Map(results.current));
    };
    frame.current = requestAnimationFrame(flush);
    timer.current = setTimeout(flush, 100);
  }, []);

  const reset = useCallback(() => {
    for (const c of controllers.current) c.abort();
    controllers.current.clear();
    results.current = new Map();
    requested.current = new Set();
    setInFlight(0);
    setError(null);
    setSnapshot(new Map());
  }, []);

  /** Adds a batch of domains to check (keeps existing results). */
  const check = useCallback(
    async (domains: string[]) => {
      const todo = domains.filter((d) => !requested.current.has(d));
      if (!todo.length) return;
      for (const d of todo) requested.current.add(d);
      const ctrl = new AbortController();
      controllers.current.add(ctrl);
      setInFlight((n) => n + 1);
      try {
        const res = await fetch("/api/check", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ domains: todo }),
          signal: ctrl.signal,
        });
        if (!res.ok || !res.body) {
          setError(res.status === 429 ? "Too many searches — slow down a little." : "Lookup failed.");
          return;
        }
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
        let buf = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done || ctrl.signal.aborted) break;
          buf += value;
          let idx: number;
          while ((idx = buf.indexOf("\n\n")) !== -1) {
            const frameTxt = buf.slice(0, idx);
            buf = buf.slice(idx + 2);
            if (!frameTxt.startsWith("data: ")) continue; // comments, `event: done`
            const r = JSON.parse(frameTxt.slice(6)) as DomainResult;
            const prev = results.current.get(r.domain);
            // Never downgrade a verified answer with a later unverified one.
            if (prev?.verified && !r.verified) continue;
            results.current.set(r.domain, r);
          }
          scheduleFlush();
        }
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError("Connection lost.");
      } finally {
        if (controllers.current.delete(ctrl)) setInFlight((n) => n - 1);
        scheduleFlush();
      }
    },
    [scheduleFlush],
  );

  useEffect(() => () => {
    for (const c of controllers.current) c.abort();
    controllers.current.clear();
    // Aborted requests must be retried after a remount (React strict mode in dev).
    requested.current = new Set();
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return { results: snapshot, loading: inFlight > 0, error, check, reset };
}
