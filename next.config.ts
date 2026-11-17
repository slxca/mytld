import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// Next injects inline bootstrap scripts, so script-src needs 'unsafe-inline' without nonces.
// Everything else is locked to our own origin. form-action must allow the OAuth providers,
// because the sign-in form posts to us and we redirect there.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://avatars.githubusercontent.com https://lh3.googleusercontent.com",
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self' https://github.com https://accounts.google.com",
  "object-src 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]),
];

const nextConfig: NextConfig = {
  async redirects() {
    return [
      // Bulk search moved into the main search box.
      { source: "/bulk", destination: "/?mode=bulk", permanent: true },
      // The landing page's internal path; its public URL is /mcp (see rewrites).
      { source: "/mcp-server", destination: "/mcp", permanent: true },
    ];
  },
  // Self-contained server bundle for the Docker image (Coolify / Hetzner).
  output: "standalone",
  // Loaded by Node at runtime instead of bundled (reads its own package.json for the version).
  serverExternalPackages: ["@mytld/mcp"],
  poweredByHeader: false,
  // /mcp serves two audiences: browsers get the landing page, MCP clients the endpoint.
  async rewrites() {
    return {
      beforeFiles: [{ source: "/mcp", has: [{ type: "header", key: "accept", value: "(?=.*text/html).*" }], destination: "/mcp-server" }],
      afterFiles: [],
      fallback: [],
    };
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
