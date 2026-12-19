import Link from "next/link";
import type { ReactNode } from "react";

/** Rahmen für die Rechtstexte (Impressum, Datenschutz). Nur Deutsch. */
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <main lang="de" className="mx-auto w-full max-w-[720px] flex-1 px-5 pb-24 pt-10 sm:pt-14">
      <Link href="/" className="eyebrow inline-flex items-center gap-1.5 transition-colors hover:!text-fg">
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M13 8H3m4.5-4.5L3 8l4.5 4.5" />
        </svg>
        Zurück
      </Link>
      <p className="eyebrow mt-10">Rechtliches · Stand {updated}</p>
      <h1 className="mt-4 font-display text-[40px] font-bold leading-[1.05] tracking-[-0.05em]">{title}</h1>
      <div className="prose-legal mt-8">{children}</div>
    </main>
  );
}
