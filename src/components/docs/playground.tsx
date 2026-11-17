"use client";

import { useEffect, useState } from "react";
import { toast } from "@/components/ui/toast";

const FILTERS = ["all", "available", "taken", "unknown"] as const;

const KEY_STORAGE = "mytld:docs:key";

interface Reply {
  status: number;
  ms: number;
  cost: string | null;
  remaining: string | null;
  body: string;
}

const input = "w-full rounded-md border border-line bg-bg px-3 py-2 font-mono text-[13px] text-fg outline-none transition-colors focus:border-brand";

/**
 * Sends a real request to /api/v1 with the visitor's own key.
 * The key lives in sessionStorage only, so it is gone when the tab closes.
 */
export function Playground({ base }: { base: string }) {
  const [key, setKey] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [domain, setDomain] = useState("hello");
  const [tlds, setTlds] = useState("com,dev,io");
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState<Reply | null>(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(KEY_STORAGE);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage only exists on the client
      if (saved) setKey(saved);
    } catch {}
  }, []);

  const path = `/api/v1/${filter}?domain=${encodeURIComponent(domain.trim())}&tlds=${encodeURIComponent(tlds.replace(/\s/g, ""))}`;
  const curl = `curl "${base}${path}" \\\n  -H "Authorization: Bearer ${key.trim() ? "mytld_…" : "YOUR_KEY"}"`;

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);

    try {
      sessionStorage.setItem(KEY_STORAGE, key.trim());
    } catch {}

    const started = performance.now();

    try {
      const res = await fetch(path, { headers: { Authorization: `Bearer ${key.trim()}` }, cache: "no-store" });
      const text = await res.text();
      let body = text;

      try {
        body = JSON.stringify(JSON.parse(text), null, 2);
      } catch {}

      setReply({
        status: res.status,
        ms: Math.round(performance.now() - started),
        cost: res.headers.get("x-tokens-cost"),
        remaining: res.headers.get("x-tokens-remaining"),
        body,
      });
    } catch {
      toast.error("Request failed. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(curl);
      toast.success("Copied to clipboard");
    } catch {
      toast.error("Could not copy");
    }
  }

  const ok = reply && reply.status < 400;

  return (
    <div className="mt-5 overflow-hidden rounded-lg border border-line">
      <form onSubmit={send} className="grid gap-4 p-4 sm:grid-cols-2">
        <label className="sm:col-span-2">
          <span className="text-xs text-faint">API key</span>
          <input
            type="password"
            autoComplete="off"
            spellCheck={false}
            placeholder="mytld_…"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            className={`${input} mt-1.5`}
          />
        </label>

        <label>
          <span className="text-xs text-faint">Filter</span>
          <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className={`${input} mt-1.5`}>
            {FILTERS.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </label>

        <label>
          <span className="text-xs text-faint">domain</span>
          <input value={domain} onChange={(e) => setDomain(e.target.value)} spellCheck={false} className={`${input} mt-1.5`} />
        </label>

        <label className="sm:col-span-2">
          <span className="text-xs text-faint">tlds</span>
          <input value={tlds} onChange={(e) => setTlds(e.target.value)} spellCheck={false} className={`${input} mt-1.5`} />
        </label>

        <div className="flex items-center gap-3 sm:col-span-2">
          <button
            type="submit"
            disabled={busy || !key.trim()}
            className="rounded-md bg-fg px-4 py-2 text-sm font-medium text-bg transition-opacity disabled:opacity-40"
          >
            {busy ? "Sending…" : "Send request"}
          </button>
          <span className="text-xs text-faint">Uses real tokens. Your key stays in this tab only.</span>
        </div>
      </form>

      <div className="border-t border-line bg-surface">
        <div className="flex items-center justify-between px-4 pt-3">
          <span className="text-xs text-faint">Request</span>
          <button type="button" onClick={copy} className="text-xs text-faint transition-colors hover:text-fg">
            Copy
          </button>
        </div>
        <pre className="overflow-x-auto px-4 pb-4 pt-2 font-mono text-[12.5px] leading-5 text-muted">{curl}</pre>
      </div>

      {reply && (
        <div className="border-t border-line" aria-live="polite">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 pt-3 font-mono text-xs">
            <span className={ok ? "text-brand" : "text-red-500"}>{reply.status}</span>
            <span className="text-faint">{reply.ms} ms</span>
            {reply.cost && <span className="text-faint">cost {reply.cost}</span>}
            {reply.remaining && <span className="text-faint">remaining {reply.remaining}</span>}
          </div>
          <pre className="max-h-[420px] overflow-auto px-4 pb-4 pt-2 font-mono text-[12.5px] leading-5 text-fg">{reply.body}</pre>
        </div>
      )}
    </div>
  );
}
