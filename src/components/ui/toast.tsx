"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Icon } from "@/components/ui/icons";

/* ───────── store (module-level, no provider needed) ───────── */

type ToastKind = "success" | "error" | "info";

type Toast = { id: number; kind: ToastKind; title: string; description?: string; duration: number };

let toasts: Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());

const MAX_VISIBLE = 4;

function push(kind: ToastKind, title: string, description?: string, duration?: number) {
  const t: Toast = { id: nextId++, kind, title, description, duration: duration ?? (kind === "error" ? 6000 : 3500) };
  toasts = [...toasts, t].slice(-MAX_VISIBLE);
  emit();
  return t.id;
}

function dismissToast(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

/** toast.success("Saved"), toast.error("Couldn't save", "Try again later") … callable from anywhere on the client. */
export const toast = {
  success: (title: string, description?: string) => push("success", title, description),
  error: (title: string, description?: string) => push("error", title, description),
  info: (title: string, description?: string) => push("info", title, description),
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getSnapshot = () => toasts;
const NO_TOASTS: Toast[] = [];
const getServerSnapshot = () => NO_TOASTS;

/* ───────── view ───────── */

const STYLE: Record<ToastKind, { icon: "check" | "ban" | "star"; cls: string }> = {
  success: { icon: "check", cls: "text-brand" },
  error: { icon: "ban", cls: "text-danger" },
  info: { icon: "star", cls: "text-muted" },
};

export function Toaster() {
  const list = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  return (
    <div
      aria-live="polite"
      aria-relevant="additions"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[110] flex flex-col items-center gap-2 p-4 sm:inset-x-auto sm:right-0 sm:items-end"
    >
      {list.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  );
}

function ToastItem({ toast: t }: { toast: Toast }) {
  useEffect(() => {
    const timer = window.setTimeout(() => dismissToast(t.id), t.duration);
    return () => window.clearTimeout(timer);
  }, [t.id, t.duration]);

  const style = STYLE[t.kind];

  return (
    <div
      role={t.kind === "error" ? "alert" : "status"}
      className="toast-in pointer-events-auto flex w-full max-w-[360px] items-start gap-3 rounded-lg border border-line bg-surface/95 px-4 py-3 shadow-2xl shadow-black/50 backdrop-blur"
    >
      <span className={`mt-0.5 ${style.cls}`}>
        <Icon name={style.icon} className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-fg">{t.title}</p>
        {t.description && <p className="mt-0.5 text-xs leading-5 text-muted">{t.description}</p>}
      </div>
      <button type="button" onClick={() => dismissToast(t.id)} aria-label="Dismiss" className="-mr-1 rounded p-0.5 text-faint hover:text-fg">
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden>
          <path d="m4 4 8 8M12 4l-8 8" />
        </svg>
      </button>
    </div>
  );
}
