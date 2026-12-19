/** Small 16px stroke icons for toasts. Inherit color via currentColor. */

const PATHS = {
  check: "m3 8.5 3 3 7-7",
  ban: "M8 1.75a6.25 6.25 0 1 0 0 12.5 6.25 6.25 0 0 0 0-12.5ZM3.6 3.6l8.8 8.8",
  star: "m8 1.75 1.9 3.9 4.3.6-3.1 3 .7 4.25L8 11.5l-3.8 2 .7-4.25-3.1-3 4.3-.6L8 1.75Z",
} as const;

type IconName = keyof typeof PATHS;

export function Icon({ name, className = "h-4 w-4" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={PATHS[name]} />
    </svg>
  );
}
