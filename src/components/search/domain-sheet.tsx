"use client";

import { useEffect, useRef, useState } from "react";
import type { DomainResult } from "@/lib/domain";
import type { DomainDetails } from "@/lib/domain-details";
import type { FavoriteItem } from "@/lib/favorites";
import { Button, buttonClass, StatusBadge } from "../ui/primitives";
import { copyDomain, STATUS_LABEL, statusOf } from "./result-grid";

/** Registrar search pages. No affiliate links: plain search URLs. */
export const REGISTRARS: { name: string; url: (d: string) => string }[] = [
  { name: "Cloudflare", url: (d) => `https://domains.cloudflare.com/?domain=${d}` },
  { name: "Porkbun", url: (d) => `https://porkbun.com/checkout/search?q=${d}` },
  { name: "Namecheap", url: (d) => `https://www.namecheap.com/domains/registration/results/?domain=${d}` },
  { name: "Spaceship", url: (d) => `https://www.spaceship.com/domain-search/?query=${d}` },
  { name: "GoDaddy", url: (d) => `https://www.godaddy.com/domainsearch/find?domainToCheck=${d}` },
];

type Load = { state: "loading" } | { state: "error" } | { state: "done"; data: DomainDetails };

function fmtDate(iso?: string) {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function age(iso?: string) {
  if (!iso) return null;
  const years = (Date.now() - new Date(iso).getTime()) / (365.25 * 864e5);
  return years >= 1 ? `${Math.floor(years)} y` : `${Math.max(1, Math.floor(years * 12))} mo`;
}

/**
 * Side panel (bottom sheet on mobile) with the registry's view of a domain.
 * Taken → RDAP details. Available → where to register it.
 */
export function DomainSheet({
  domain,
  result,
  saved,
  onToggle,
  onClose,
}: {
  domain: string;
  result?: DomainResult;
  saved: boolean;
  onToggle: (f: FavoriteItem) => void;
  onClose: () => void;
}) {
  const status = statusOf(result);
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const panel = useRef<HTMLDivElement>(null);

  // Fetch details only for names that aren't confirmed free.
  const wantsDetails = status === "taken" || status === "unknown";

  useEffect(() => {
    if (!wantsDetails) return;
    const ctrl = new AbortController();
    fetch(`/api/domain/${encodeURIComponent(domain)}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data: DomainDetails) => setLoad({ state: "done", data }))
      .catch((e) => {
        if ((e as Error)?.name !== "AbortError") setLoad({ state: "error" });
      });
    return () => ctrl.abort();
  }, [domain, wantsDetails]);

  // Esc closes; focus moves into the panel and back afterwards.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      previous?.focus?.();
    };
  }, [onClose]);

  const dot = domain.indexOf(".");
  const details = load.state === "done" ? load.data : null;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`Details for ${domain}`}>
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" />

      <div
        ref={panel}
        tabIndex={-1}
        className="sheet-in absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-card border-t border-line bg-surface outline-none sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-[420px] sm:rounded-none sm:border-l sm:border-t-0"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
          <div className="min-w-0">
            <h2 className="break-all font-mono text-xl font-semibold">
              {domain.slice(0, dot)}
              <span className={status === "available" ? "text-ok" : "text-faint"}>{domain.slice(dot)}</span>
            </h2>
            <div className="mt-2">
              <StatusBadge status={status}>{STATUS_LABEL[status]}</StatusBadge>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close" className="!px-1.5">
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden>
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </Button>
        </div>

        <div className="flex gap-2 px-6 pt-5">
          <Button variant="secondary" size="sm" onClick={() => onToggle({ kind: "domain", value: domain })} className={saved ? "!text-fav" : undefined}>
            {saved ? "★ Saved" : "☆ Save"}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => copyDomain(domain)}>
            Copy
          </Button>
          <a href={`https://${domain}`} target="_blank" rel="noopener noreferrer nofollow" className={buttonClass("secondary", "sm")}>
            Visit ↗
          </a>
        </div>

        {/* ── available: where to register ── */}
        {status !== "taken" && (
          <section className="px-6 pt-6">
            <h3 className="eyebrow">{status === "available" ? "Register at" : "Try at a registrar"}</h3>
            <ul className="mt-3 overflow-hidden rounded-card border border-line">
              {REGISTRARS.map((r) => (
                <li key={r.name} className="border-b border-line last:border-b-0">
                  <a
                    href={r.url(domain)}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="flex h-11 items-center justify-between px-4 text-sm text-fg transition-colors hover:bg-raised"
                  >
                    {r.name}
                    <span className="text-faint">↗</span>
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[12px] text-faint">Plain links, no affiliate tracking. Prices vary by registrar.</p>
          </section>
        )}

        {/* ── taken / unknown: registry data ── */}
        {wantsDetails && (
          <section className="px-6 pb-8 pt-6">
            <h3 className="eyebrow">Registry data (RDAP)</h3>

            {load.state === "loading" && (
              <div className="mt-3 space-y-2" aria-busy>
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-5 animate-pulse rounded bg-raised" style={{ width: `${80 - i * 12}%` }} />
                ))}
              </div>
            )}

            {load.state === "error" && <p className="mt-3 text-sm text-muted">This registry has no RDAP service or didn&apos;t answer. Try a WHOIS client for details.</p>}

            {details && !details.registered && <p className="mt-3 text-sm text-muted">The registry has no record of this domain.</p>}

            {details?.registered && (
              <dl className="mt-3 divide-y divide-line rounded-card border border-line text-sm">
                <Field label="Registrar">
                  {details.registrarUrl ? (
                    <a href={details.registrarUrl} target="_blank" rel="noopener noreferrer nofollow" className="underline decoration-line-strong underline-offset-4 hover:decoration-fg">
                      {details.registrar ?? details.registrarUrl}
                    </a>
                  ) : (
                    (details.registrar ?? "—")
                  )}
                </Field>
                <Field label="Registered">
                  {fmtDate(details.created) ?? "—"}
                  {details.created && <span className="ml-2 text-faint">{age(details.created)}</span>}
                </Field>
                <Field label="Expires">{fmtDate(details.expires) ?? "—"}</Field>
                <Field label="Updated">{fmtDate(details.updated) ?? "—"}</Field>
                {details.nameservers?.length ? (
                  <Field label="Nameservers">
                    <span className="block space-y-0.5 font-mono text-[12px]">
                      {details.nameservers.map((n) => (
                        <span key={n} className="block truncate">
                          {n}
                        </span>
                      ))}
                    </span>
                  </Field>
                ) : null}
                {details.status?.length ? (
                  <Field label="Status">
                    <span className="flex flex-wrap gap-1">
                      {details.status.map((s) => (
                        <span key={s} className="rounded border border-line px-1.5 py-0.5 font-mono text-[11px] text-muted">
                          {s}
                        </span>
                      ))}
                    </span>
                  </Field>
                ) : null}
              </dl>
            )}

            {details?.rdapUrl && (
              <a href={details.rdapUrl} target="_blank" rel="noopener noreferrer nofollow" className="mt-3 inline-block text-[12px] text-faint hover:text-muted">
                Raw RDAP ↗
              </a>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[110px_1fr] gap-3 px-4 py-2.5">
      <dt className="text-faint">{label}</dt>
      <dd className="min-w-0 text-fg">{children}</dd>
    </div>
  );
}
