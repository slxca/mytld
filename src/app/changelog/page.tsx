import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Changelog",
  description: "What's new in my.tld: releases, improvements and fixes.",
};

type Kind = "new" | "improved" | "fixed";

type Release = {
  version: string;
  date: string;
  title: string;
  summary: string;
  stage: "Development" | "Beta" | "Release";
  changes: [Kind, string][];
  link?: [string, string];
};

const RELEASES: Release[] = [
  {
    version: "1.5.0",
    date: "2026-11-17",
    title: "Sign in with my.tld for AI tools",
    stage: "Release",
    summary: "Connect Claude Code, Claude.ai, Cursor or VS Code to my.tld by signing in in your browser. No API key to copy.",
    changes: [
      ["new", "OAuth sign-in for the MCP server at mytld.dev/mcp, with a consent page that shows exactly what an app may do."],
      ["new", "Connected apps in the dashboard: see which AI tools have access, how many tokens they used, and disconnect them any time."],
      ["new", "Custom connectors in Claude.ai and ChatGPT: paste mytld.dev/mcp and sign in."],
      ["improved", "Clients that don't sign in now get the discovery details they need, which fixes the \"no OAuth found\" error in Claude Code."],
      ["improved", "The data export and privacy policy cover connected apps."],
    ],
    link: ["Set up the MCP server", "/mcp"],
  },
  {
    version: "1.4.0",
    date: "2026-11-17",
    title: "MCP server",
    stage: "Release",
    summary: "AI assistants can now check domains with my.tld: at mytld.dev/mcp, using the same tokens as the API.",
    changes: [
      ["new", "Remote MCP endpoint at mytld.dev/mcp (Streamable HTTP) for Claude, Cursor, VS Code, Windsurf and any MCP client."],
      ["new", "Tools to check a name across endings, check one domain, suggest available names and list supported endings."],
      ["improved", "MCP calls use the same tokens and limits as the API, and the dashboard shows where each request came from."],
    ],
    link: ["Set up the MCP server", "/mcp"],
  },
  {
    version: "1.3.0",
    date: "2026-11-17",
    title: "Redesign",
    stage: "Release",
    summary: "A denser, calmer interface: more results at a glance, light and dark mode, bulk search right in the search box and details for every domain.",
    changes: [
      ["new", "Light and dark mode with a theme switch. The system setting is the default."],
      ["new", "Bulk mode in the search box: the field grows into a list for up to 500 domains, with CSV export."],
      ["new", "Domain details in a side panel: registrar, registration and expiry date, nameservers and status from RDAP."],
      ["new", "Registrar links for available names. Plain links, no affiliate tracking."],
      ["new", "Your country's ending is ranked near the top, guessed from your browser language. You can turn it off."],
      ["new", "Keyboard navigation: arrow keys move through results, Enter opens details, F saves, C copies."],
      ["improved", "Results as a grid with filter chips for available, taken, unverified and saved."],
      ["improved", "Dashboard with a sidebar: favorites with live status, account, settings and data & privacy."],
      ["improved", "Admin area with KPI cards, trend lines and a new engine page for sources, latency and rate-limited registries."],
      ["improved", "The data export now covers everything stored about an account."],
      ["improved", "Accessibility: better contrast, screen reader announcements, a skip link and reduced motion support."],
      ["improved", "A simpler home page without extra cards and recent searches."],
    ],
  },
  {
    version: "1.2.0",
    date: "2026-11-16",
    title: "Public API & dashboard",
    stage: "Release",
    summary: "Check availability from your own code. Every account gets 25,000 tokens and a live usage dashboard.",
    changes: [
      ["new", "Public API at /api/v1 with path filters: all, available, taken, unknown."],
      ["new", "API keys: create and revoke them in the dashboard. Only a hash is stored."],
      ["new", "25,000 tokens per account, one per checked ending. Invalid requests cost nothing."],
      ["new", "Dashboard with overview, live API usage and account settings."],
      ["new", "API docs and this changelog."],
      ["improved", "Data export now includes API keys and usage."],
    ],
    link: ["Read the docs", "/docs"],
  },
  {
    version: "1.1.0",
    date: "2026-11-13",
    title: "Open-source engine",
    stage: "Release",
    summary: "The lookup engine moved into its own MIT-licensed package, @mytld/engine, and now powers the site straight from npm.",
    changes: [
      ["new", "@mytld/engine on npm: DNS, RDAP and WHOIS in one call, streaming results."],
      ["improved", "Cleaner internals with the same speed: ~100 ms for taken names."],
      ["improved", "Adaptive pacing per registry, so rate limits hit less often."],
    ],
  },
  {
    version: "1.0.0",
    date: "2026-11-09",
    title: "Public release",
    stage: "Release",
    summary: "my.tld is live. Fast, honest availability checks, free and without ads.",
    changes: [
      ["new", "Sign in with email link, GitHub or Google. Favorites sync across devices."],
      ["new", "Account export and deletion, privacy policy and imprint in English and German."],
      ["new", "Admin area with stats, roles and moderation."],
      ["improved", "Security headers, rate limits and input checks across the app."],
      ["fixed", "Service unavailable behind some proxies on IPv6-only networks."],
    ],
  },
  {
    version: "0.9.0",
    date: "2026-11-05",
    title: "Honest results",
    stage: "Beta",
    summary: "A missing DNS record no longer counts as free. Only a registry answer marks a name as available.",
    changes: [
      ["new", "“Unverified” state when the registry doesn't answer."],
      ["new", "Browse all supported endings with filters."],
      ["improved", "Wider layout and a calmer, product-first design."],
      ["fixed", "False “taken” results for .ch and .li."],
    ],
  },
  {
    version: "0.1.0",
    date: "2026-11-01",
    title: "First lines of code",
    stage: "Development",
    summary: "The first prototype: type a name, see every ending stream in within moments.",
    changes: [
      ["new", "Search across the top 25 endings, 500+ on demand."],
      ["new", "DNS first, then RDAP and WHOIS as fallback."],
      ["new", "Favorites for domains and endings, stored locally."],
    ],
  },
];

const KIND: Record<Kind, { label: string; cls: string }> = {
  new: { label: "New", cls: "border-brand/30 bg-brand/10 text-brand" },
  improved: { label: "Improved", cls: "border-info/25 bg-info/10 text-info" },
  fixed: { label: "Fixed", cls: "border-warn/25 bg-warn/10 text-warn" },
};

const fmt = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default function ChangelogPage() {
  return (
    <main className="mx-auto w-full max-w-[720px] flex-1 px-5 pb-24 pt-14 sm:pt-20">
      <p className="eyebrow">Changelog</p>
      <h1 className="mt-4 font-display text-[40px] font-bold leading-[1.05] tracking-[-0.05em]">What&apos;s new.</h1>
      <p className="mt-4 max-w-[34rem] text-sm leading-6 text-muted">From the first prototype to the public API. New things, improvements and fixes.</p>

      <ol className="relative mt-14 border-l border-line">
        {RELEASES.map((r, i) => (
          <li key={r.version} className="relative pb-14 pl-7 last:pb-0 sm:pl-9">
            <span
              aria-hidden
              className={`absolute -left-[5px] top-1.5 h-[9px] w-[9px] rounded-full ring-4 ring-bg ${i === 0 ? "bg-brand" : "bg-line-strong"}`}
            />

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-mono text-sm text-fg">v{r.version}</span>
              <span className="rounded border border-line px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-faint">{r.stage}</span>
              {i === 0 && <span className="rounded border border-brand/30 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-brand">Latest</span>}
              <time dateTime={r.date} className="font-mono text-xs text-faint sm:ml-auto">
                {fmt(r.date)}
              </time>
            </div>

            <h2 className="mt-3 font-display text-2xl font-bold tracking-[-0.04em]">{r.title}</h2>
            <p className="mt-2 text-sm leading-6 text-muted">{r.summary}</p>

            <ul className="mt-5 space-y-2.5">
              {r.changes.map(([kind, text]) => (
                <li key={text} className="grid grid-cols-[5.5rem_1fr] items-baseline gap-3 text-sm leading-6">
                  <span className={`justify-self-start rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase leading-none tracking-wider ${KIND[kind].cls}`}>
                    {KIND[kind].label}
                  </span>
                  <span className="text-fg/90">{text}</span>
                </li>
              ))}
            </ul>

            {r.link && (
              <Link href={r.link[1]} className="mt-5 inline-block text-sm text-muted transition-colors hover:text-fg">
                {r.link[0]} <span aria-hidden>→</span>
              </Link>
            )}
          </li>
        ))}
      </ol>
    </main>
  );
}
