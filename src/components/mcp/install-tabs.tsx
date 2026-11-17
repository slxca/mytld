"use client";

import { useState } from "react";
import { toast } from "@/components/ui/toast";

export interface InstallTab {
  id: string;
  label: string;
  hint: string;
  code: string;
}

/** Client tabs with a copy button. All snippets are server-rendered into the HTML for SEO. */
export function InstallTabs({ tabs }: { tabs: InstallTab[] }) {
  const [active, setActive] = useState(tabs[0].id);

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success("Copied to clipboard");
    } catch {
      toast.error("Couldn't copy", "Select the snippet and copy it manually.");
    }
  };

  return (
    <div className="mt-5">
      <div role="tablist" aria-label="MCP clients" className="flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={active === t.id}
            aria-controls={`install-${t.id}`}
            onClick={() => setActive(t.id)}
            className={`h-8 rounded-md px-3 text-sm transition-colors ${
              active === t.id ? "bg-raised text-fg ring-1 ring-line-strong" : "text-muted hover:text-fg"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tabs.map((t) => (
        <div key={t.id} id={`install-${t.id}`} role="tabpanel" hidden={active !== t.id}>
          <p className="mt-4 text-sm leading-6 text-muted">{t.hint}</p>
          <div className="relative mt-3">
            <pre className="overflow-x-auto rounded-md border border-line bg-surface p-4 pr-20 font-mono text-[12.5px] leading-5 text-muted">{t.code}</pre>
            <button
              type="button"
              onClick={() => copy(t.code)}
              className="absolute right-2 top-2 h-7 rounded-md border border-line bg-bg px-2.5 text-xs text-muted transition-colors hover:text-fg"
            >
              Copy
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
