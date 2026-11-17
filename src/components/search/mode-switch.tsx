export type SearchMode = "search" | "bulk";

/** Each mode has its own accent color for the icon, like a tool palette. */
const MODES: { mode: SearchMode; label: string; icon: string; color: string }[] = [
  { mode: "search", label: "Search", icon: "M7 12.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11ZM11 11l3.5 3.5", color: "text-brand" },
  { mode: "bulk", label: "Bulk", icon: "M2.5 4h11M2.5 8h11M2.5 12h7", color: "text-info" },
];

/** Mode tabs at the bottom of the search box. The active one is filled with the brand color. */
export function ModeSwitch({ value, onChange }: { value: SearchMode; onChange: (m: SearchMode) => void }) {
  return (
    <div role="tablist" aria-label="Search mode" className="flex shrink-0 gap-1 rounded-[8px] bg-bg p-1">
      {MODES.map(({ mode, label, icon, color }) => {
        const on = mode === value;
        return (
          <button
            key={mode}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(mode)}
            className={`inline-flex h-7 items-center gap-1.5 rounded-ctl px-2.5 text-sm transition-colors ${
              on ? "bg-brand text-brand-ink" : "text-muted hover:bg-raised hover:text-fg"
            }`}
          >
            <svg viewBox="0 0 16 16" className={`h-4 w-4 transition-colors ${on ? "" : color}`} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
              <path d={icon} />
            </svg>
            {label}
          </button>
        );
      })}
    </div>
  );
}
