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
const REPO = "https://github.com/my-tld/mytld-mcp";
const NPM = "https://www.npmjs.com/package/@mytld/mcp";

const TITLE = "Domain availability MCP server";
const DESCRIPTION = `Let Claude, Cursor & any AI agent check domain availability across ${ALL_TLDS.length}+ TLDs. Registry-verified results. Hosted or self-hosted, open source.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: ["MCP server", "Model Context Protocol", "domain availability", "domain checker", "Claude", "Cursor", "RDAP", "WHOIS", "AI agent tools"],
  alternates: { canonical: "/mcp" },
  openGraph: { type: "website", url: "/mcp", title: `${TITLE} · ${site.name}`, description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: `${TITLE} · ${site.name}`, description: DESCRIPTION },
};

/* ── content ── */

const STDIO_JSON = `{
  "mcpServers": {
    "mytld": {
      "command": "npx",
      "args": ["-y", "@mytld/mcp"],
      "env": { "MYTLD_API_KEY": "mytld_…" }
    }
  }
}`;

const TABS: InstallTab[] = [
  {
    id: "claude-code",
    label: "Claude Code",
    hint: "Remote, through my.tld. Or run it locally without a key: claude mcp add mytld -- npx -y @mytld/mcp",
    code: `claude mcp add --transport http mytld ${ENDPOINT} \\\n  --header "Authorization: Bearer mytld_…"`,
  },
  {
    id: "claude-desktop",
    label: "Claude Desktop",
    hint: "Settings → Developer → Edit config. Leave out env to run lookups on your machine.",
    code: STDIO_JSON,
  },
  {
    id: "cursor",
    label: "Cursor",
    hint: "~/.cursor/mcp.json (global) or .cursor/mcp.json (project).",
    code: `{
  "mcpServers": {
    "mytld": {
      "url": "${ENDPOINT}",
      "headers": { "Authorization": "Bearer mytld_…" }
    }
  }
}`,
  },
  {
    id: "vscode",
    label: "VS Code",
    hint: ".vscode/mcp.json. VS Code asks for the key once and stores it securely.",
    code: `{
  "inputs": [
    { "id": "mytld-key", "type": "promptString", "description": "my.tld API key", "password": true }
  ],
  "servers": {
    "mytld": {
      "type": "http",
      "url": "${ENDPOINT}",
      "headers": { "Authorization": "Bearer \${input:mytld-key}" }
    }
  }
}`,
  },
  {
    id: "windsurf",
    label: "Windsurf",
    hint: "~/.codeium/windsurf/mcp_config.json",
    code: STDIO_JSON,
  },
  {
    id: "other",
    label: "Any client",
    hint: "Streamable HTTP, stateless. Send your key as a bearer token.",
    code: `URL:     ${ENDPOINT}\nHeader:  Authorization: Bearer mytld_…\n\n# or stdio:\nnpx -y @mytld/mcp`,
  },
];

const TOOLS: [string, string, string][] = [
  ["check_name", "One name across many endings (default: top 25). Filter by available, taken or unknown.", "1 token per ending"],
  ["check_domain", "One full domain, like hello.dev.", "1 token"],
  ["suggest_domains", "Builds name variations from keywords and returns only confirmed-available ones.", "1 token per checked domain, max 60"],
  ["list_tlds", "Every supported ending, optionally filtered.", "free"],
];

const MODES: [string, string, string][] = [
  ["Runs on", "my.tld servers", "your machine"],
  ["Setup", "API key from your dashboard", "nothing, npx -y @mytld/mcp"],
  ["Cost", "1 token per checked ending", "free"],
  ["Speed", "shared cache, warm registry limits", "cold cache, your IP's registry limits"],
  ["Privacy", "requests logged for your usage stats", "nothing sent to my.tld"],
];

const FAQ: [string, string][] = [
  ["What is MCP?", "The Model Context Protocol is an open standard that lets AI assistants call external tools. With the my.tld server, your assistant can check real domain availability instead of guessing."],
  ["Which AI tools are supported?", "Every MCP client: Claude Code, Claude Desktop, Cursor, VS Code with Copilot, Windsurf, Zed and others. Remote clients use the URL, local ones run the npm package."],
  ["Do I need an API key?", "Only for the hosted server. Without a key, the npm package checks domains on your own machine with the open-source my.tld engine."],
  ["How much does it cost?", "Nothing. Hosted checks use the same free tokens as the API: one per checked ending. Need more? Write to hello@mytld.dev."],
  ["Can the AI say a domain is free when it isn't?", "my.tld only reports available after the registry confirmed it. Names without a registry answer come back as unverified, and the server tells the model not to treat them as free."],
  ["Is it open source?", "Yes, MIT licensed. The MCP server and the lookup engine are both on GitHub."],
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
      alternateName: "@mytld/mcp",
      description: DESCRIPTION,
      url: ENDPOINT,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Any",
      offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
      softwareHelp: `${BASE}/docs`,
      downloadUrl: NPM,
      codeRepository: REPO,
      license: "https://opensource.org/licenses/MIT",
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
        Let Claude, Cursor and any MCP client check {ALL_TLDS.length}+ endings with the same DNS-plus-registry verification as my.tld. Hosted with your API key, or
        self-hosted for free. Open source.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-xs text-faint">
        <span className="select-all text-fg">{ENDPOINT}</span>
        <a href={NPM} className="transition-colors hover:text-brand">
          npm
        </a>
        <a href={REPO} className="transition-colors hover:text-brand">
          GitHub
        </a>
      </div>

      <nav aria-label="On this page" className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm text-faint">
        {[
          ["install", "Install"],
          ["tools", "Tools"],
          ["modes", "Hosted or self-hosted"],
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
          Hosted: create a key in your{" "}
          <Link href="/dashboard/api" className={linkCls}>
            dashboard
          </Link>{" "}
          and paste it where it says <code className="font-mono text-fg">mytld_…</code>. Self-hosted: drop the key and lookups run on your machine.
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

      <Section id="modes" title="Hosted or self-hosted">
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[30rem] text-left text-sm">
            <thead className="text-faint">
              <tr className="border-b border-line">
                <th className="py-3 pr-4 font-normal" />
                <th className="py-3 pr-4 font-medium text-fg">Hosted</th>
                <th className="py-3 font-medium text-fg">Self-hosted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-muted">
              {MODES.map(([label, hosted, local]) => (
                <tr key={label}>
                  <th scope="row" className="py-3 pr-4 font-normal text-faint">
                    {label}
                  </th>
                  <td className="py-3 pr-4">{hosted}</td>
                  <td className="py-3">{local}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
