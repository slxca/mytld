"use client";

import { useSyncExternalStore } from "react";

/**
 * Theme handling without a dependency.
 *
 * - The choice ("light" | "dark" | "system") lives in localStorage.
 * - ThemeScript runs before first paint and sets <html data-theme>, so there is no flash.
 * - "system" removes the attribute and lets the CSS media query decide.
 */

export type ThemeChoice = "light" | "dark" | "system";

const KEY = "mytld:theme";
const EVENT = "mytld:theme";

const BOOT = `try{var t=localStorage.getItem("${KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

/** Inline, render-blocking script for <head>. Allowed by the CSP ('unsafe-inline'). */
export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: BOOT }} />;
}

function read(): ThemeChoice {
  try {
    const value = localStorage.getItem(KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

function apply(choice: ThemeChoice) {
  try {
    if (choice === "system") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, choice);
  } catch {
    // storage blocked: the theme still applies for this page view
  }

  if (choice === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = choice;

  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useTheme() {
  const choice = useSyncExternalStore(subscribe, read, () => "system" as ThemeChoice);
  return { choice, setChoice: apply };
}

const NEXT: Record<ThemeChoice, ThemeChoice> = { system: "light", light: "dark", dark: "system" };

const LABEL: Record<ThemeChoice, string> = { system: "System theme", light: "Light theme", dark: "Dark theme" };

const PATH: Record<ThemeChoice, string> = {
  system: "M2.5 3.5h11v7h-11zM6 13.5h4M8 10.5v3",
  light: "M8 5.25a2.75 2.75 0 1 0 0 5.5 2.75 2.75 0 0 0 0-5.5ZM8 1.5v1.25M8 13.25v1.25M1.5 8h1.25M13.25 8h1.25M3.4 3.4l.9.9M11.7 11.7l.9.9M3.4 12.6l.9-.9M11.7 4.3l.9-.9",
  dark: "M13 9.5A5.5 5.5 0 0 1 6.5 3a5.5 5.5 0 1 0 6.5 6.5Z",
};

/** Cycles system → light → dark. */
export function ThemeToggle() {
  const { choice, setChoice } = useTheme();

  return (
    <button
      type="button"
      onClick={() => setChoice(NEXT[choice])}
      title={`${LABEL[choice]} (click to change)`}
      aria-label={LABEL[choice]}
      className="grid h-8 w-8 place-items-center rounded-ctl text-muted transition-colors hover:bg-raised hover:text-fg"
    >
      <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={PATH[choice]} />
      </svg>
    </button>
  );
}
