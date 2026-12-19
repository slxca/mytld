"use client";

import { useEffect, useRef } from "react";
import type { DomainResult } from "@/lib/domain";
import { Button, buttonClass, StatusBadge } from "../ui/primitives";
import { RegistrarList } from "./registrar-list";
import { RegistryDetails } from "./registry-details";
import { copyDomain, STATUS_LABEL, statusOf } from "./result-grid";

/**
 * Side panel (bottom sheet on mobile) with the registry's view of a domain.
 * Taken → RDAP details. Available → where to register it.
 */
export function DomainSheet({ domain, result, onClose }: { domain: string; result?: DomainResult; onClose: () => void }) {
  const status = statusOf(result);
  const panel = useRef<HTMLDivElement>(null);

  // Registry details only make sense for names that aren't confirmed free.
  const wantsDetails = status === "taken" || status === "unknown";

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
          <Button variant="secondary" size="sm" onClick={() => copyDomain(domain)}>
            Copy
          </Button>
          <a href={`https://${domain}`} target="_blank" rel="noopener noreferrer nofollow" className={buttonClass("secondary", "sm")}>
            Visit ↗
          </a>
        </div>

        {status !== "taken" && <RegistrarList domain={domain} available={status === "available"} />}
        {wantsDetails && <RegistryDetails domain={domain} />}
      </div>
    </div>
  );
}
