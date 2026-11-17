import type { Metadata } from "next";
import Link from "next/link";
import { BASE, Code, DocPage, linkCls, P, Section } from "@/components/docs/ui";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Docs",
  description: "Check domain availability from your own code or AI tools. Quickstart, API reference with a live playground, and the my.tld MCP server.",
};

const REQUEST = `curl "${BASE}/api/v1/available?domain=hello&tlds=com,dev,io" \\
  -H "Authorization: Bearer mytld_…"`;

const RESPONSE = `{
  "domain": "hello",
  "filter": "available",
  "cost": 3,
  "remaining": 24997,
  "count": 1,
  "results": [
    { "domain": "hello.dev", "tld": "dev", "status": "available", "verified": true, "source": "rdap" }
  ]
}`;

const CARDS: [href: string, title: string, text: string][] = [
  ["/docs/api", "Check domains", "The endpoint, its parameters and a playground to try it live."],
  ["/docs/mcp", "MCP server", "Let Claude, Cursor and other AI tools check domains for you."],
  ["/docs/authentication", "Authentication & tokens", "API keys, OAuth for MCP and how tokens are counted."],
  ["/docs/errors", "Errors", "Every error code and what to do about it."],
];

export default function DocsHome() {
  return (
    <DocPage
      eyebrow="Docs"
      title={
        <>
          Build with <span className="text-brand">my.tld</span>.
        </>
      }
      intro="Check domain availability from your scripts, apps and AI tools, with the same DNS-plus-registry verification as the website. One endpoint, plain JSON."
      toc={[
        ["quickstart", "Quickstart"],
        ["status", "What the status means"],
        ["next", "Next steps"],
      ]}
    >
      <Section id="quickstart" title="Quickstart">
        <ol className="mt-4 space-y-6 text-sm leading-6 text-muted">
          <li>
            <span className="text-fg">1. Get a key.</span>{" "}
            <Link href="/login?callbackUrl=/dashboard/api" className={linkCls}>
              Sign in
            </Link>{" "}
            and create one in your{" "}
            <Link href="/dashboard/api" className={linkCls}>
              dashboard
            </Link>
            . It is shown once, so copy it right away.
          </li>
          <li>
            <span className="text-fg">2. Send a request.</span> Ask which of three endings are free for &quot;hello&quot;:
            <Code>{REQUEST}</Code>
          </li>
          <li>
            <span className="text-fg">3. Read the answer.</span> Each checked ending cost one token:
            <Code>{RESPONSE}</Code>
          </li>
        </ol>
        <P>
          Prefer clicking? Try it in the{" "}
          <Link href="/docs/api#playground" className={linkCls}>
            playground
          </Link>
          .
        </P>
      </Section>

      <Section id="status" title="What the status means">
        <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm leading-6 text-muted marker:text-faint">
          <li>
            <span className="text-fg">available</span>: the registry confirmed nobody owns it.
          </li>
          <li>
            <span className="text-fg">taken</span>: the name is registered (it has DNS, or the registry says so).
          </li>
          <li>
            <span className="text-fg">unknown</span>: no registry answer. It may or may not be free. Never treat it as available.
          </li>
        </ul>
      </Section>

      <Section id="next" title="Next steps">
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {CARDS.map(([href, title, text]) => (
            <Link key={href} href={href} className="rounded-md border border-line p-4 transition-colors hover:border-line-strong">
              <p className="text-sm text-fg">{title} →</p>
              <p className="mt-1 text-sm leading-6 text-muted">{text}</p>
            </Link>
          ))}
        </div>
        <P>
          Want to run the lookups yourself? The engine behind my.tld is{" "}
          <a href={site.github} target="_blank" rel="noopener noreferrer" className={linkCls}>
            open source on GitHub
          </a>
          .
        </P>
      </Section>
    </DocPage>
  );
}
