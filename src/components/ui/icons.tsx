/** Small 16px stroke icons for menus. Inherit color via currentColor. */

const PATHS = {
  coins: "M8 5.5c2.5 0 4.5-.9 4.5-2S10.5 1.5 8 1.5s-4.5.9-4.5 2 2 2 4.5 2Zm-4.5-2v4c0 1.1 2 2 4.5 2s4.5-.9 4.5-2v-4m-9 4v4c0 1.1 2 2 4.5 2s4.5-.9 4.5-2v-4",
  plus: "M8 3v10M3 8h10",
  gauge: "M2.5 11a5.5 5.5 0 1 1 11 0M8 11l2.5-3.5M4.5 13.5h7",
  power: "M8 1.75v6M4.6 3.9a5.25 5.25 0 1 0 6.8 0",
  key: "M10 2.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM7.5 8.5 2 14m1.5-1.5 1.5 1.5m0-3 1.5 1.5",
  shield: "M8 1.5 2.75 3.5v4c0 3.2 2.2 5.6 5.25 7 3.05-1.4 5.25-3.8 5.25-7v-4L8 1.5Z",
  ban: "M8 1.75a6.25 6.25 0 1 0 0 12.5 6.25 6.25 0 0 0 0-12.5ZM3.6 3.6l8.8 8.8",
  check: "m3 8.5 3 3 7-7",
  trash: "M2.5 4h11M6 4V2.5h4V4m-6 0 .7 9.5h6.6L12 4M6.75 6.5v4.5m2.5-4.5v4.5",
  grid: "M2.5 2.5h4.25v4.25H2.5zM9.25 2.5h4.25v4.25H9.25zM2.5 9.25h4.25v4.25H2.5zM9.25 9.25h4.25v4.25H9.25z",
  star: "m8 1.75 1.9 3.9 4.3.6-3.1 3 .7 4.25L8 11.5l-3.8 2 .7-4.25-3.1-3 4.3-.6L8 1.75Z",
  logout: "M6 2.5H3v11h3m4-8.5L13 8l-3 3m3-3H6",
  user: "M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-5.5 6.5c.5-2.8 2.8-4.5 5.5-4.5s5 1.7 5.5 4.5",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "h-4 w-4" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={PATHS[name]} />
    </svg>
  );
}
