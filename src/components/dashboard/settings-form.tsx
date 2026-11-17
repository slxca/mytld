"use client";

import { useSyncExternalStore } from "react";
import { type ThemeChoice, useTheme } from "../theme";
import { Card, CardHeader } from "../ui/primitives";

/* ── Geo ranking preference (per browser) ───────────────────── */

const GEO_KEY = "mytld:geo";
const GEO_EVENT = "mytld:geo";

function readGeo() {
  try {
    return localStorage.getItem(GEO_KEY) !== "off";
  } catch {
    return true;
  }
}

function subscribeGeo(cb: () => void) {
  window.addEventListener(GEO_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(GEO_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** Whether to rank the visitor's country ending near the top. Default on. */
export function useGeoRanking() {
  const enabled = useSyncExternalStore(subscribeGeo, readGeo, () => true);
  const set = (on: boolean) => {
    try {
      if (on) localStorage.removeItem(GEO_KEY);
      else localStorage.setItem(GEO_KEY, "off");
    } catch {}
    window.dispatchEvent(new Event(GEO_EVENT));
  };
  return [enabled, set] as const;
}

/* ── Form ───────────────────────────────────────────────────── */

const THEMES: [ThemeChoice, string][] = [
  ["system", "System"],
  ["light", "Light"],
  ["dark", "Dark"],
];

export function SettingsForm() {
  const { choice, setChoice } = useTheme();
  const [geo, setGeo] = useGeoRanking();

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="Appearance" description="Stored in this browser." />
        <div className="px-5 py-4">
          <div role="radiogroup" aria-label="Theme" className="inline-flex rounded-ctl border border-line p-0.5">
            {THEMES.map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={choice === value}
                onClick={() => setChoice(value)}
                className={`h-7 rounded-[4px] px-3 text-xs transition-colors ${choice === value ? "bg-raised text-fg" : "text-muted hover:text-fg"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title="Search" description="Stored in this browser." />
        <div className="flex items-start justify-between gap-6 px-5 py-4">
          <span>
            <span className="block text-sm text-fg">Rank my country&apos;s ending first</span>
            <span className="mt-0.5 block text-[13px] text-muted">Guessed from your browser language, e.g. .de for German. No IP lookup.</span>
          </span>
          <Switch checked={geo} onChange={setGeo} label="Rank my country's ending first" />
        </div>
      </Card>
    </div>
  );
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${checked ? "bg-brand" : "bg-line-strong"}`}
    >
      <span aria-hidden className={`block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${checked ? "translate-x-4" : "translate-x-0"}`} />
    </button>
  );
}
