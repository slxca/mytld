"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { createApiKey, disconnectApp, revokeApiKey } from "@/app/dashboard/actions";
import { useDialog } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import type { UsageSnapshot } from "@/lib/api-usage";

const POLL_MS = 4000;
const nf = new Intl.NumberFormat("en-US");

function fmtTime(iso: string) {
  return new Date(iso).toLocaleString("en-GB", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

const noop = () => () => {};

/** Times are rendered in the viewer's time zone, so only after hydration. */
function LocalTime({ iso }: { iso: string }) {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  return <>{mounted ? fmtTime(iso) : "…"}</>;
}

export function ApiDashboard({ initial }: { initial: UsageSnapshot }) {
  const [usage, setUsage] = useState(initial);
  const [live, setLive] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard/usage", { cache: "no-store" });

      if (!res.ok) {
        setLive(false);
        return;
      }

      setUsage((await res.json()) as UsageSnapshot);
      setLive(true);
    } catch {
      setLive(false);
    }
  }, []);

  // Live tracking: poll while the tab is visible, refresh immediately when it comes back.
  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const id = window.setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);

    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [refresh]);

  const total = usage.credits + usage.used30d;
  const pct = total > 0 ? Math.min(100, (usage.credits / total) * 100) : 0;
  const maxDay = Math.max(1, ...usage.daily.map((d) => d.tokens));

  return (
    <>
      {/* ── balance ── */}
      <section className="mt-10 rounded-md border border-line bg-surface p-5">
        <div className="flex items-center justify-between">
          <p className="eyebrow">Tokens left</p>
          <span className="flex items-center gap-1.5 text-xs text-faint">
            <span className={`h-1.5 w-1.5 rounded-full ${live ? "animate-pulse bg-brand" : "bg-faint"}`} />
            {live ? "Live" : "Offline"}
          </span>
        </div>
        <p className="mt-2 font-display text-[44px] font-bold leading-none tracking-[-0.04em] tabular-nums">{nf.format(usage.credits)}</p>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-raised" aria-hidden>
          <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${pct}%` }} />
        </div>
        <dl className="mt-5 grid grid-cols-3 gap-4 text-sm">
          <Stat label="Used today" value={usage.usedToday} />
          <Stat label="Used, 30 days" value={usage.used30d} />
          <Stat label="Requests, 30 days" value={usage.requests30d} />
        </dl>
      </section>

      {/* ── daily chart ── */}
      <section className="mt-6 rounded-md border border-line bg-surface p-5">
        <p className="eyebrow">Tokens per day, last {usage.daily.length} days (UTC)</p>
        <div className="mt-4 flex h-24 items-end gap-1">
          {usage.daily.map((d) => (
            <div key={d.day} className="group relative flex h-full flex-1 items-end">
              <div
                className={`w-full rounded-sm ${d.tokens ? "bg-brand/70 group-hover:bg-brand" : "bg-raised"}`}
                style={{ height: `${d.tokens ? Math.max(4, (d.tokens / maxDay) * 100) : 4}%` }}
              />
              <span className="pointer-events-none absolute bottom-full left-1/2 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded border border-line bg-bg px-1.5 py-0.5 font-mono text-[11px] text-fg group-hover:block">
                {d.day.slice(5)}: {nf.format(d.tokens)} tokens · {d.requests} req
              </span>
            </div>
          ))}
        </div>
      </section>

      <KeysSection keys={usage.keys} onChange={refresh} />

      <AppsSection apps={usage.apps} onChange={refresh} />

      {/* ── recent requests ── */}
      <section className="mt-14">
        <p className="eyebrow">Recent requests</p>
        {usage.recent.length === 0 ? (
          <p className="mt-3 text-sm text-faint">No requests yet. They show up here within seconds.</p>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-md border border-line">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-raised text-xs text-faint">
                <tr>
                  <th className="px-3 py-2 font-normal">Time</th>
                  <th className="px-2 py-2 font-normal">Request</th>
                  <th className="px-2 py-2 font-normal">Key / app</th>
                  <th className="px-2 py-2 text-right font-normal">Status</th>
                  <th className="px-3 py-2 text-right font-normal">Tokens</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line bg-surface">
                {usage.recent.map((r) => (
                  <tr key={r.id}>
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-xs text-faint">
                      <LocalTime iso={r.at} />
                    </td>
                    <td className="max-w-[220px] truncate px-2 py-2 font-mono text-xs text-muted">
                      {r.source === "mcp" && <span className="mr-1.5 rounded bg-raised px-1 py-px text-[10px] text-brand">MCP</span>}
                      {r.source === "mcp" ? r.filter : `/${r.filter}`}
                      {r.name ? ` · ${r.name}` : ""}
                      {r.tlds ? ` · ${r.tlds} ${r.tlds === 1 ? "TLD" : "TLDs"}` : ""}
                    </td>
                    <td className="max-w-[120px] truncate px-2 py-2 text-xs text-faint">{r.key ?? r.app ?? "revoked"}</td>
                    <td className={`px-2 py-2 text-right font-mono text-xs ${r.status === 200 ? "text-brand" : "text-warn/80"}`}>{r.status}</td>
                    <td className="px-3 py-2 text-right font-mono text-xs text-fg">{r.cost ? `−${nf.format(r.cost)}` : "0"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="mt-14 text-sm text-muted">
        Endpoints, parameters and error codes are in the{" "}
        <Link href="/docs" className="text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg">
          API docs
        </Link>
        . Using Claude, Cursor or another AI tool? The same keys work with the{" "}
        <Link href="/mcp" prefetch={false} className="text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg">
          MCP server
        </Link>
        .
      </p>
    </>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt className="text-xs text-faint">{label}</dt>
      <dd className="mt-1 font-mono tabular-nums text-fg">{nf.format(value)}</dd>
    </div>
  );
}

/* ───────── keys ───────── */

function KeysSection({ keys, onChange }: { keys: UsageSnapshot["keys"]; onChange: () => Promise<void> }) {
  const [name, setName] = useState("");
  const [created, setCreated] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const { dialog, confirm } = useDialog();
  const [pending, start] = useTransition();

  const create = () =>
    start(async () => {
      setCopied(false);

      try {
        const r = await createApiKey(name);

        if (!r.ok) {
          toast.error("Couldn't create key", r.error);
          return;
        }

        setCreated(r.key);
        setName("");
        toast.success("API key created", "Copy it now. It won't be shown again.");
        await onChange();
      } catch {
        toast.error("Couldn't create key", "Please try again.");
      }
    });

  const revoke = (id: string, keyName: string) => {
    void (async () => {
      const ok = await confirm({ title: `Revoke "${keyName}"?`, body: "Apps using this key stop working immediately.", confirmLabel: "Revoke", tone: "danger" });
      if (!ok) return;

      start(async () => {
        const r = await revokeApiKey(id).catch(() => ({ ok: false }));

        if (r.ok) toast.success("Key revoked", keyName);
        else toast.error("Couldn't revoke key", "Please try again.");

        await onChange();
      });
    })();
  };

  const copy = async () => {
    if (!created) return;

    try {
      await navigator.clipboard.writeText(created);
      setCopied(true);
      toast.success("Copied to clipboard");
    } catch {
      toast.error("Couldn't copy", "Select the key and copy it manually.");
    }
  };

  return (
    <section className="mt-14">
      {dialog}
      <p className="eyebrow">API keys</p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          create();
        }}
        className="mt-3 flex gap-2"
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={40}
          placeholder="Key name, e.g. production"
          aria-label="Key name"
          className="h-10 min-w-0 flex-1 rounded-md border border-line bg-surface px-3 text-sm outline-none placeholder:text-faint focus:border-line-strong"
        />
        <button
          disabled={pending}
          className="h-10 shrink-0 rounded-md bg-brand px-4 text-sm font-medium text-brand-ink transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          Create key
        </button>
      </form>


      {created && (
        <div className="mt-3 rounded-md border border-brand/30 bg-brand/[0.06] p-4">
          <p className="text-sm text-fg">Copy your key now. It won&apos;t be shown again.</p>
          <div className="mt-2 flex gap-2">
            <code className="min-w-0 flex-1 truncate rounded border border-line bg-bg px-3 py-2 font-mono text-[13px] text-fg">{created}</code>
            <button type="button" onClick={copy} className="shrink-0 rounded border border-line px-3 text-sm text-muted hover:text-fg">
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        </div>
      )}

      {keys.length > 0 && (
        <ul className="mt-4 divide-y divide-line rounded-md border border-line bg-surface">
          {keys.map((k) => (
            <li key={k.id} className="flex items-center justify-between gap-4 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm text-fg">{k.name}</p>
                <p className="truncate font-mono text-xs text-faint">
                  {k.prefix}… · {k.lastUsedAt ? <>last used <LocalTime iso={k.lastUsedAt} /></> : "never used"}
                </p>
              </div>
              <button
                type="button"
                disabled={pending}
                onClick={() => revoke(k.id, k.name)}
                className="h-7 shrink-0 rounded border border-line px-2 text-xs text-danger/80 hover:border-danger/40"
              >
                Revoke
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ───────── connected apps (OAuth) ───────── */

function AppsSection({ apps, onChange }: { apps: UsageSnapshot["apps"]; onChange: () => Promise<void> }) {
  const { dialog, confirm } = useDialog();
  const [pending, start] = useTransition();

  const disconnect = (id: string, name: string) => {
    void (async () => {
      const ok = await confirm({
        title: `Disconnect ${name}?`,
        body: "It loses access immediately. You can connect it again any time by signing in from the app.",
        confirmLabel: "Disconnect",
        tone: "danger",
      });

      if (!ok) return;

      start(async () => {
        const r = await disconnectApp(id).catch(() => ({ ok: false }));

        if (r.ok) toast.success("App disconnected", name);
        else toast.error("Couldn't disconnect", "Please try again.");

        await onChange();
      });
    })();
  };

  return (
    <section className="mt-14">
      {dialog}
      <p className="eyebrow">Connected apps</p>

      {apps.length === 0 ? (
        <p className="mt-3 text-sm text-faint">
          No apps yet. AI tools like Claude Code or Cursor show up here after you sign in from them via the{" "}
          <Link href="/mcp" prefetch={false} className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg">
            MCP server
          </Link>
          .
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-line rounded-md border border-line bg-surface">
          {apps.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-4 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm text-fg">
                  {a.name}
                  {a.publisher && <span className="ml-2 font-mono text-xs text-faint">{a.publisher}</span>}
                </p>
                <p className="truncate text-xs text-faint">
                  connected <LocalTime iso={a.createdAt} /> · {a.lastUsedAt ? <>last used <LocalTime iso={a.lastUsedAt} /></> : "not used yet"} ·{" "}
                  {nf.format(a.tokens30d)} tokens in 30 days
                </p>
              </div>
              <button
                type="button"
                disabled={pending}
                onClick={() => disconnect(a.id, a.name)}
                className="h-7 shrink-0 rounded border border-line px-2 text-xs text-danger/80 hover:border-danger/40"
              >
                Disconnect
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
