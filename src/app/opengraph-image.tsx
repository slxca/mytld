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
        <div style={{ display: "flex", fontSize: 36, fontWeight: 700 }}>
          my<span style={{ color: "#34d399" }}>.</span>tld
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
