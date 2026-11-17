import type { Metadata } from "next";
import Link from "next/link";
import { BASE, Code, DocPage, linkCls, P, Section } from "@/components/docs/ui";
import { getSettings } from "@/lib/settings";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Authentication & tokens · Docs",
  description: "API keys, OAuth for the MCP server and how my.tld tokens are counted.",
};

export default async function AuthDocs() {
  const settings = await getSettings();

  return (
    <DocPage
      eyebrow="Getting started"
      title="Authentication & tokens"
      intro="Every request needs an API key. Every checked ending costs one token from your free balance."
      toc={[
        ["keys", "API keys"],
        ["oauth", "OAuth (MCP)"],
        ["tokens", "Tokens"],
      ]}
    >
      <Section id="keys" title="API keys">
        <P>
          <Link href="/login?callbackUrl=/dashboard/api" className={linkCls}>
            Sign in
          </Link>{" "}
          and create a key in your{" "}
          <Link href="/dashboard/api" className={linkCls}>
            dashboard
          </Link>
          . Send it with every request as a bearer token. Keys are shown once; we only store a hash. Keep them on your server, never in browser code.
        </P>
        <Code>{"Authorization: Bearer mytld_…"}</Code>
      </Section>

      <Section id="oauth" title="OAuth (MCP)">
        <P>
          AI tools connecting to the{" "}
          <Link href="/docs/mcp" className={linkCls}>
            MCP server
          </Link>{" "}
          can let users sign in instead of pasting a key: OAuth 2.1 with PKCE (S256), Client ID Metadata Documents or dynamic client registration, and tokens bound
          to <code className="font-mono text-fg">{BASE}/mcp</code>. Those tokens don&apos;t work on the REST API. Discovery starts at:
        </P>
        <Code>{`${BASE}/.well-known/oauth-protected-resource/mcp\n${BASE}/.well-known/oauth-authorization-server`}</Code>
      </Section>

      <Section id="tokens" title="Tokens">
        <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm leading-6 text-muted marker:text-faint">
          <li>Every new account starts with {settings.defaultCredits.toLocaleString("en-US")} tokens.</li>
          <li>Each checked ending costs one token, whatever the filter. Duplicate endings in one request count once.</li>
          <li>Invalid requests are rejected right away and cost nothing.</li>
          <li>
            Responses carry <span className="font-mono text-fg">X-Tokens-Cost</span> and <span className="font-mono text-fg">X-Tokens-Remaining</span>.
          </li>
          <li>
            Need more? Write to{" "}
            <a href={`mailto:${site.contact}`} className={linkCls}>
              {site.contact}
            </a>
            .
          </li>
        </ul>
      </Section>
    </DocPage>
  );
}
