"use client";

import { type ReactNode, useEffect, useState } from "react";
import type { DomainDetails } from "@/server/domain-details";

type Load = { state: "loading" } | { state: "error" } | { state: "done"; data: DomainDetails };

function fmtDate(iso?: string) {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

function age(iso?: string) {
  if (!iso) return null;
  const years = (Date.now() - new Date(iso).getTime()) / (365.25 * 864e5);
  return years >= 1 ? `${Math.floor(years)} y` : `${Math.max(1, Math.floor(years * 12))} mo`;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[110px_1fr] gap-3 px-4 py-2.5">
      <dt className="text-faint">{label}</dt>
      <dd className="min-w-0 text-fg">{children}</dd>
    </div>
  );
}

/** What the registry says about a registered domain (RDAP, loaded from /api/domain/[name]). */
export function RegistryDetails({ domain }: { domain: string }) {
  const [load, setLoad] = useState<Load>({ state: "loading" });

  useEffect(() => {
    const ctrl = new AbortController();
    fetch(`/api/domain/${encodeURIComponent(domain)}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data: DomainDetails) => setLoad({ state: "done", data }))
      .catch((e) => {
        if ((e as Error)?.name !== "AbortError") setLoad({ state: "error" });
      });
    return () => ctrl.abort();
  }, [domain]);

  const details = load.state === "done" ? load.data : null;

  return (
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
  );
}
