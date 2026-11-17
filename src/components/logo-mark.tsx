/** The my.tld mark (same artwork as src/app/icon.svg). */
export function LogoMark({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 2000 2000" width={size} height={size} aria-hidden className={className}>
      <rect width="2000" height="2000" rx="360" fill="#0b2a20" />
      <circle cx="857" cy="857" r="405" fill="none" stroke="#34d399" strokeWidth="185" />
      <path d="m1150 1150 395 395" stroke="#34d399" strokeWidth="170" strokeLinecap="round" />
    </svg>
  );
}
