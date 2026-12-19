"use client";

import type { Ref } from "react";

/**
 * The big single-line search field. Enter submits (skipping the debounce), Esc clears.
 * It shrinks once results are shown; a thin bar under it shows check progress.
 */
export function SearchBox({
  value,
  onChange,
  onSubmit,
  onClear,
  compact,
  progress,
  inputRef,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onClear: () => void;
  /** Results are on screen: use the smaller size. */
  compact: boolean;
  /** 0..1 while checking; `null` hides the bar. */
  progress: number | null;
  inputRef?: Ref<HTMLTextAreaElement>;
}) {
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className={`group relative w-full rounded-card border-2 border-line-strong bg-surface transition-colors focus-within:border-brand ${compact ? "" : "mx-auto max-w-[960px]"}`}
    >
      <div className="flex items-start gap-3 px-4">
        {/* A textarea so long input never overflows the box; newlines are stripped. */}
        <textarea
          ref={inputRef}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\n/g, ""))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onSubmit();
            }
            if (e.key === "Escape" && value) {
              e.preventDefault();
              onClear();
            }
          }}
          placeholder="Start typing here…"
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          aria-label="Domain name"
          className={`no-scrollbar block min-w-0 flex-1 resize-none overflow-hidden whitespace-nowrap bg-transparent font-display font-medium tracking-[-0.03em] text-fg outline-none transition-[height,padding,font-size,line-height] duration-500 ease-snappy placeholder:text-faint ${
            compact
              ? "h-14 py-[15px] text-xl leading-[26px] sm:text-2xl sm:leading-[26px]"
              : "h-20 py-[18px] text-4xl leading-[44px] sm:h-24 sm:py-[22px] sm:text-5xl sm:leading-[52px]"
          }`}
        />
      </div>

      {progress !== null && (
        <span
          className="absolute inset-x-3 -bottom-0.5 h-0.5 origin-left rounded-full bg-brand transition-[transform,opacity] duration-300"
          style={{ transform: `scaleX(${progress})`, opacity: progress < 1 ? 1 : 0 }}
        />
      )}
    </form>
  );
}
