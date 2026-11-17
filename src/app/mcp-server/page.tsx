import type { Metadata } from "next";
import Link from "next/link";
import { InstallTabs, type InstallTab } from "@/components/mcp/install-tabs";
import { site } from "@/lib/site";
import { ALL_TLDS } from "@/lib/tlds";

/**
 * Landing page + docs for the MCP server.
 *
 * Served at /mcp: browsers (Accept: text/html) are rewritten here in next.config.ts,
 * MCP clients hit the endpoint in app/mcp/route.ts. Canonical is always /mcp.
 */

const BASE = site.url.replace(/\/$/, "");
const ENDPOINT = `${BASE}/mcp`;

const TITLE = "Domain availability MCP server";
const DESCRIPTION = `Let Claude, Cursor & any AI agent check domain availability across ${ALL_TLDS.length}+ TLDs. Registry-verified results. Sign in with my.tld, no setup.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: ["MCP server", "Model Context Protocol", "domain availability", "domain checker", "Claude", "Cursor", "RDAP", "WHOIS", "AI agent tools"],
  alternates: { canonical: "/mcp" },
  openGraph: { type: "website", url: "/mcp", title: `${TITLE} · ${site.name}`, description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: `${TITLE} · ${site.name}`, description: DESCRIPTION },
};

/* ── content ── */

const TABS: InstallTab[] = [
  {
    id: "claude-code",
    label: "Claude Code",
    hint: "Then run /mcp in Claude Code and choose Authenticate. Your browser opens, you sign in with my.tld, done. No key to copy.",
    code: `claude mcp add --transport http mytld ${ENDPOINT}`,
  },
  {
    id: "connectors",
    label: "Claude.ai, Desktop & ChatGPT",
    hint: "Settings → Connectors → Add custom connector. Paste the URL and sign in with my.tld when asked.",
    code: ENDPOINT,
  },
  {
    id: "cursor",
    label: "Cursor",
    hint: "~/.cursor/mcp.json (global) or .cursor/mcp.json (project). Cursor asks you to sign in on first use.",
    code: `{
  "mcpServers": {
    "mytld": { "url": "${ENDPOINT}" }
  }
}`,
  },
  {
    id: "vscode",
    label: "VS Code",
    hint: ".vscode/mcp.json. VS Code opens the my.tld sign-in when the server starts.",
    code: `{
  "servers": {
    "mytld": { "type": "http", "url": "${ENDPOINT}" }
  }
}`,
  },
  {
    id: "api-key",
    label: "With an API key",
    hint: "For scripts, CI and clients without OAuth. Create a key in your dashboard and send it as a bearer token.",
    code: `claude mcp add --transport http mytld ${ENDPOINT} \\\n  --header "Authorization: Bearer mytld_…"\n\n# any client\nURL:     ${ENDPOINT}\nHeader:  Authorization: Bearer mytld_…`,
  },
];

const TOOLS: [string, string, string][] = [
  ["check_name", "One name across many endings (default: top 25). Filter by available, taken or unknown.", "1 token per ending"],
  ["check_domain", "One full domain, like hello.dev.", "1 token"],
  ["suggest_domains", "Builds name variations from keywords and returns only confirmed-available ones.", "1 token per checked domain, max 60"],
  ["list_tlds", "Every supported ending, optionally filtered.", "free"],
];

const FAQ: [string, string][] = [
  ["What is MCP?", "The Model Context Protocol is an open standard that lets AI assistants call external tools. With the my.tld server, your assistant can check real domain availability instead of guessing."],
  ["Which AI tools are supported?", "Every MCP client: Claude Code, Claude Desktop, Cursor, VS Code with Copilot, Windsurf, Zed and others. Add the URL and sign in."],
  ["Do I need an API key?", "No. Clients that support OAuth (Claude Code, Claude.ai, Cursor, VS Code) let you sign in with your my.tld account in the browser. API keys still work for scripts and older clients."],
  ["What can a connected app do?", "Only check domains, using tokens from your balance. It never sees your email, favorites or settings. Disconnect it any time under Dashboard → API → Connected apps."],
  ["How much does it cost?", "Nothing. Hosted checks use the same free tokens as the API: one per checked ending. Need more? Write to hello@mytld.dev."],
  ["Can the AI say a domain is free when it isn't?", "my.tld only reports available after the registry confirmed it. Names without a registry answer come back as unverified, and the server tells the model not to treat them as free."],
  ["Is it open source?", "The lookup engine is: @mytld/engine, MIT licensed, on GitHub."],
];

/* ── layout bits (same as /docs) ── */

const linkCls = "text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg";

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-16 scroll-mt-20">
      <h2 className="font-display text-2xl font-bold tracking-[-0.04em]">
        <a href={`#${id}`} className="group inline-flex items-baseline gap-2">
          <span className="font-mono text-base text-brand/60 transition-colors group-hover:text-brand">#</span>
          {title}
        </a>
      </h2>
      {children}
    </section>
  );
}

function JsonLd() {
  const data = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "my.tld MCP server",
      description: DESCRIPTION,
      url: ENDPOINT,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Any",
      offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
      softwareHelp: `${BASE}/docs`,
      publisher: { "@type": "Organization", name: site.name, url: BASE },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: site.name, item: BASE },
        { "@type": "ListItem", position: 2, name: "MCP server", item: ENDPOINT },
      ],
    },
  ];

  // "<" is escaped so the JSON can never close the script tag.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

/* ── page ── */

export default function McpPage() {
  return (
    <main className="mx-auto w-full max-w-[720px] flex-1 px-5 pb-24 pt-14 sm:pt-20">
      <JsonLd />

      <p className="eyebrow !text-brand">MCP server</p>
      <h1 className="mt-4 font-display text-[40px] font-bold leading-[1.05] tracking-[-0.05em]">
        Domain checks for your <span className="text-brand">AI tools</span>.
      </h1>
      <p className="mt-4 max-w-[34rem] text-sm leading-6 text-muted">
        Let Claude, Cursor and any MCP client check {ALL_TLDS.length}+ endings with the same DNS-plus-registry verification as my.tld. Sign in with your my.tld account
        and ask.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-xs text-faint">
        <span className="select-all text-fg">{ENDPOINT}</span>
      </div>

      <nav aria-label="On this page" className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm text-faint">
        {[
          ["install", "Install"],
          ["tools", "Tools"],
          ["tokens", "Tokens"],
          ["faq", "FAQ"],
        ].map(([id, label]) => (
          <a key={id} href={`#${id}`} className="transition-colors hover:text-brand">
            {label}
          </a>
        ))}
      </nav>

      <Section id="install" title="Install">
        <p className="mt-3 text-sm leading-6 text-muted">
          Add the URL and sign in with your my.tld account when your client asks. No key to copy. Prefer a key? Create one in your{" "}
          <Link href="/dashboard/api" className={linkCls}>
            dashboard
          </Link>
          .
        </p>
        <InstallTabs tabs={TABS} />
      </Section>

      <Section id="tools" title="Tools">
        <dl className="mt-5 divide-y divide-line border-y border-line text-sm">
          {TOOLS.map(([name, desc, cost]) => (
            <div key={name} className="grid gap-1 py-4 sm:grid-cols-[10rem_1fr]">
              <dt className="font-mono text-fg">{name}</dt>
              <dd className="text-muted">
                {desc} <span className="text-faint">· {cost}</span>
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm leading-6 text-muted">
          Results are <span className="text-fg">available</span> (the registry confirmed it), <span className="text-fg">taken</span>, or{" "}
          <span className="text-fg">unverified</span> (no registry answer, may or may not be free). Your assistant is told never to call an unverified name free.
        </p>
      </Section>

      <Section id="tokens" title="Tokens">
        <p className="mt-3 text-sm leading-6 text-muted">
          The hosted server bills exactly like the{" "}
          <Link href="/docs" className={linkCls}>
            API
          </Link>
          : one token per checked ending, from the same free balance. Failed or invalid calls cost nothing. Every tool result shows what was used and what&apos;s left,
          and your{" "}
          <Link href="/dashboard/api" className={linkCls}>
            dashboard
          </Link>{" "}
          lists MCP and API requests side by side.
        </p>
      </Section>

      <Section id="faq" title="FAQ">
        <div className="mt-5 divide-y divide-line border-y border-line">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-4">
              <summary className="cursor-pointer list-none text-sm text-fg marker:hidden">
                <h3 className="inline">{q}</h3>
              </summary>
              <p className="mt-2 text-sm leading-6 text-muted">{a}</p>
            </details>
          ))}
        </div>
      </Section>
    </main>
  );
}
