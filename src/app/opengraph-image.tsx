import { ImageResponse } from "next/og";

export const alt = "my.tld: find a domain that’s still free";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const ROWS: [string, boolean][] = [
  ["launchpad.dev", true],
  ["launchpad.com", false],
  ["launchpad.ai", true],
  ["launchpad.io", false],
];

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#0b0b0c",
          color: "#ededed",
          fontFamily: "monospace",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 36, fontWeight: 700 }}>
          <svg viewBox="0 0 2000 2000" width={48} height={48}>
            <rect width="2000" height="2000" rx="360" fill="#0b2a20" />
            <circle cx="857" cy="857" r="405" fill="none" stroke="#34d399" strokeWidth="185" />
            <path d="m1150 1150 395 395" stroke="#34d399" strokeWidth="170" strokeLinecap="round" />
          </svg>
          <span style={{ display: "flex" }}>my<span style={{ color: "#34d399" }}>.</span>tld</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: -2, fontFamily: "sans-serif" }}>Find a domain that’s</div>
          <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: -2, fontFamily: "sans-serif" }}>still free.</div>
        </div>
        <div style={{ display: "flex", gap: 16 }}>
          {ROWS.map(([d, free]) => (
            <div
              key={d}
              style={{
                display: "flex",
                padding: "12px 20px",
                borderRadius: 14,
                fontSize: 26,
                border: `1px solid ${free ? "rgba(52,211,153,0.45)" : "rgba(255,255,255,0.12)"}`,
                color: free ? "#6ee7b7" : "rgba(237,237,237,0.4)",
                background: free ? "rgba(52,211,153,0.08)" : "transparent",
              }}
            >
              {d}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
