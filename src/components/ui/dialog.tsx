"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Tone = "default" | "danger";

type ConfirmOptions = {
  title: string;
  body?: React.ReactNode;
  confirmLabel?: string;
  tone?: Tone;
};

type PromptOptions = ConfirmOptions & {
  label?: string;
  placeholder?: string;
  initial?: string;
  inputMode?: "text" | "numeric";
  /** Allow submitting an empty value (e.g. "reset to default"). */
  allowEmpty?: boolean;
  /** Return an error message to keep the dialog open. */
  validate?: (value: string) => string | null;
  multiline?: boolean;
};

type Request =
  | { kind: "confirm"; options: ConfirmOptions; resolve: (ok: boolean) => void }
  | { kind: "prompt"; options: PromptOptions; resolve: (value: string | null) => void };

/**
 * Promise-based replacement for window.confirm / window.prompt, rendered as an in-app modal.
 *
 *   const { dialog, confirm, prompt } = useDialog();
 *   if (await confirm({ title: "Delete?" })) …
 *   return <>{dialog}…</>;
 */
export function useDialog() {
  const [request, setRequest] = useState<Request | null>(null);

  const confirm = useCallback(
    (options: ConfirmOptions) => new Promise<boolean>((resolve) => setRequest({ kind: "confirm", options, resolve })),
    [],
  );

  const prompt = useCallback(
    (options: PromptOptions) => new Promise<string | null>((resolve) => setRequest({ kind: "prompt", options, resolve })),
    [],
  );

  const close = (result: boolean | string | null) => {
    if (!request) return;
    if (request.kind === "confirm") request.resolve(result === true);
    else request.resolve(typeof result === "string" ? result : null);
    setRequest(null);
  };

  const dialog = request ? <DialogView key={request.options.title} request={request} onClose={close} /> : null;

  return { dialog, confirm, prompt };
}

function DialogView({ request, onClose }: { request: Request; onClose: (result: boolean | string | null) => void }) {
  const { options } = request;
  const isPrompt = request.kind === "prompt";
  const p = isPrompt ? (options as PromptOptions) : null;

  const [value, setValue] = useState(p?.initial ?? "");
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  // Latest onClose without re-running the mount effect (which would steal focus on every keystroke).
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (isPrompt) {
      inputRef.current?.focus();
      inputRef.current?.select();
    } else {
      confirmRef.current?.focus();
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current(isPrompt ? null : false);
    };

    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [isPrompt]);

  const submit = () => {
    if (!isPrompt) return onClose(true);

    const v = value.trim();
    if (!v && !p?.allowEmpty) return setError("Please enter a value.");

    const message = v ? (p?.validate?.(v) ?? null) : null;
    if (message) return setError(message);

    onClose(v);
  };

  const danger = options.tone === "danger";

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center p-4 sm:items-center" role="presentation">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px]" onClick={() => onClose(isPrompt ? null : false)} />

      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="relative w-full max-w-[420px] rounded-lg border border-line bg-surface p-5 shadow-2xl shadow-black/50"
      >
        <h2 id="dialog-title" className="font-display text-lg font-bold tracking-[-0.02em] text-fg">
          {options.title}
        </h2>
        {options.body && <div className="mt-2 text-sm leading-6 text-muted">{options.body}</div>}

        {isPrompt && (
          <label className="mt-4 block">
            {p?.label && <span className="mb-1.5 block text-xs text-faint">{p.label}</span>}
            {p?.multiline ? (
              <textarea
                ref={inputRef}
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  setError(null);
                }}
                placeholder={p.placeholder}
                rows={3}
                maxLength={500}
                className="w-full resize-none rounded-md border border-line bg-bg px-3 py-2 text-sm text-fg outline-none placeholder:text-faint focus:border-brand/60"
              />
            ) : (
              <input
                ref={inputRef}
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  setError(null);
                }}
                placeholder={p?.placeholder}
                inputMode={p?.inputMode}
                autoComplete="off"
                spellCheck={false}
                className="h-10 w-full rounded-md border border-line bg-bg px-3 font-mono text-sm text-fg outline-none placeholder:text-faint focus:border-brand/60"
              />
            )}
          </label>
        )}

        {error && <p className="mt-2 text-sm text-rose-300">{error}</p>}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => onClose(isPrompt ? null : false)}
            className="h-9 rounded-md border border-line px-3.5 text-sm text-muted transition-colors hover:border-line-strong hover:text-fg"
          >
            Cancel
          </button>
          <button
            ref={confirmRef}
            type="submit"
            className={`h-9 rounded-md px-3.5 text-sm font-medium transition-opacity hover:opacity-90 ${
              danger ? "bg-rose-500/90 text-white" : "bg-brand text-brand-ink"
            }`}
          >
            {options.confirmLabel ?? (isPrompt ? "Save" : "Confirm")}
          </button>
        </div>
      </form>
    </div>
  );
}
