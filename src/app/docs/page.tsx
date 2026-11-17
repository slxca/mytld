import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "API docs",
  description: "Check domain availability from your own code. Endpoints, parameters, tokens and error codes of the my.tld API.",
};

const BASE = site.url.replace(/\/$/, "");

const FILTERS: [string, string][] = [
  ["all", "Every checked domain."],
  ["available", "Only domains the registry confirmed as available."],
  ["taken", "Only registered domains."],
  ["unknown", "Only domains the registry gave no answer for. Not proof that they are free."],
];

const params = (maxTlds: number): [string, string, string][] => [
  ["domain", "required", 'The name without an ending, e.g. "hello". Internationalized names like "müller" work too.'],
  ["tlds", "required", `Comma-separated endings, e.g. "com,dev,io". Up to ${maxTlds} per request, each must be supported (see Endings).`],
];

const FIELDS: [string, string][] = [
  ["domain", "The checked name, in ASCII (punycode for internationalized names)."],
  ["filter", "The filter from the path."],
  ["cost", "Tokens this request used: one per unique TLD."],
  ["remaining", "Your token balance after this request."],
  ["count", "Number of entries in results."],
  ["results[].status", "available, taken or unknown."],
  ["results[].verified", "true when a registry (or a DNS delegation) confirmed the status."],
  ["results[].source", "Where the answer came from: dns, rdap, whois or cache."],
];

const errors = (rateLimit: number): [string, string, string][] => [
  ["400", "missing_parameter · invalid_domain · invalid_tld · too_many_tlds", "Bad input. Rejected before anything is charged."],
  ["401", "unauthorized", "Missing or invalid API key."],
  ["402", "insufficient_tokens", "Your balance is lower than the request's cost. Nothing is charged."],
  ["403", "forbidden · api_access_disabled", "The account is suspended, or API access was disabled for it."],
  ["404", "unknown_filter", "The path is not one of the filters above."],
  ["429", "rate_limited", `More than ${rateLimit} requests per minute. Retry after the time in Retry-After.`],
  ["503", "api_disabled", "The API is temporarily switched off. Retry later."],
];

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

const ERROR_BODY = `{
  "error": {
    "code": "invalid_tld",
    "message": "One or more TLDs are invalid or not supported.",
    "invalid": ["notatld"]
  }
}`;

const JS = `const res = await fetch(
  "${BASE}/api/v1/available?domain=hello&tlds=com,dev,io",
  { headers: { Authorization: \`Bearer \${process.env.MYTLD_API_KEY}\` } },
);
const { results, remaining } = await res.json();`;

function Code({ children }: { children: string }) {
  return <pre className="mt-4 overflow-x-auto rounded-md border border-line bg-surface p-4 font-mono text-[12.5px] leading-5 text-muted">{children}</pre>;
}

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

const linkCls = "text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg";

export default async function DocsPage() {
  const settings = await getSettings();

  return (
    <main className="mx-auto w-full max-w-[720px] flex-1 px-5 pb-24 pt-14 sm:pt-20">
      <p className="eyebrow !text-brand">Docs</p>
      <h1 className="mt-4 font-display text-[40px] font-bold leading-[1.05] tracking-[-0.05em]">The my.tld <span className="text-brand">API</span>.</h1>
      <p className="mt-4 max-w-[34rem] text-sm leading-6 text-muted">
        Check availability from your own scripts and apps with the same DNS-plus-registry verification as the website. One endpoint, plain JSON.
      </p>

      <nav className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm text-faint">
        {[
          ["auth", "Authentication"],
          ["tokens", "Tokens"],
          ["endpoint", "Endpoint"],
          ["response", "Response"],
          ["errors", "Errors"],
          ["examples", "Examples"],
        ].map(([id, label]) => (
          <a key={id} href={`#${id}`} className="transition-colors hover:text-brand">
            {label}
          </a>
        ))}
      </nav>

      <Section id="auth" title="Authentication">
        <p className="mt-3 text-sm leading-6 text-muted">
          <Link href="/login?callbackUrl=/dashboard/api" className={linkCls}>
            Sign in
          </Link>{" "}
          and create a key in your{" "}
          <Link href="/dashboard/api" className={linkCls}>
            dashboard
          </Link>
          . Send it with every request. Keys are shown once; we only store a hash. Keep them on your server, never in browser code.
        </p>
        <Code>{"Authorization: Bearer mytld_…"}</Code>
        <p className="mt-4 text-sm leading-6 text-muted">
          <span className="text-fg">OAuth (MCP only).</span> AI tools connecting to the{" "}
          <Link href="/mcp" prefetch={false} className={linkCls}>
            MCP server
          </Link>{" "}
          can let users sign in instead of pasting a key: OAuth 2.1 with PKCE (S256), Client ID Metadata Documents or dynamic client registration, and tokens
          bound to <code className="font-mono text-fg">{BASE}/mcp</code>. Those tokens don&apos;t work on this REST API. Discovery starts at:
        </p>
        <Code>{`${BASE}/.well-known/oauth-protected-resource/mcp\n${BASE}/.well-known/oauth-authorization-server`}</Code>
      </Section>

      <Section id="tokens" title="Tokens">
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-6 text-muted marker:text-faint">
          <li>Every new account starts with {settings.defaultCredits.toLocaleString("en-US")} tokens.</li>
          <li>Each checked TLD costs one token, whatever the filter. Duplicate TLDs in one request count once.</li>
          <li>Invalid requests are rejected right away and cost nothing.</li>
          <li>
            Need more? Write to{" "}
            <a href={`mailto:${site.contact}`} className={linkCls}>
              {site.contact}
            </a>
            .
          </li>
        </ul>
      </Section>

      <Section id="endpoint" title="Endpoint">
        <div className="mt-4 flex items-center gap-3 overflow-x-auto rounded-md border border-line bg-surface p-4 font-mono text-[12.5px]">
          <span className="rounded border border-brand/30 bg-brand/10 px-1.5 py-0.5 text-[11px] font-medium text-brand">GET</span>
          <span className="whitespace-nowrap text-fg">
            /api/v1/<span className="text-brand">{"{filter}"}</span>?domain=<span className="text-brand">{"{name}"}</span>&amp;tlds=<span className="text-brand">{"{tld,tld,…}"}</span>
          </span>
        </div>

        <p className="eyebrow mt-8 !text-brand/80">Path filters</p>
        <dl className="mt-3 divide-y divide-line border-y border-line text-sm">
          {FILTERS.map(([name, desc]) => (
            <div key={name} className="grid grid-cols-[11rem_1fr] gap-4 py-2.5">
              <dt className="font-mono text-fg">/api/v1/<span className="text-brand">{name}</span></dt>
              <dd className="text-muted">{desc}</dd>
            </div>
          ))}
        </dl>

        <p className="eyebrow mt-8 !text-brand/80">Query parameters</p>
        <dl className="mt-3 divide-y divide-line border-y border-line text-sm">
          {params(settings.maxTldsPerRequest).map(([name, req, desc]) => (
            <div key={name} className="grid grid-cols-[11rem_1fr] gap-4 py-2.5">
              <dt className="font-mono text-fg">
                {name} <span className="text-xs text-brand/80">{req}</span>
              </dt>
              <dd className="text-muted">
                {desc}
                {name === "tlds" && (
                  <>
                    {" "}
                    <Link href="/tlds" className={linkCls}>
                      All endings
                    </Link>
                  </>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="response" title="Response">
        <Code>{RESPONSE}</Code>
        <dl className="mt-5 divide-y divide-line border-y border-line text-sm">
          {FIELDS.map(([name, desc]) => (
            <div key={name} className="grid grid-cols-[11rem_1fr] gap-4 py-2.5">
              <dt className="font-mono text-fg">{name}</dt>
              <dd className="text-muted">{desc}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm leading-6 text-muted">
          Headers <span className="font-mono text-fg">X-Tokens-Cost</span> and <span className="font-mono text-fg">X-Tokens-Remaining</span> carry the same numbers.
        </p>
      </Section>

      <Section id="errors" title="Errors">
        <Code>{ERROR_BODY}</Code>
        <div className="mt-5 divide-y divide-line border-y border-line text-sm">
          {errors(settings.apiRateLimit).map(([status, code, desc]) => (
            <div key={status} className="grid grid-cols-[3.5rem_1fr] gap-x-4 gap-y-0.5 py-2.5">
              <span className="font-mono text-fg">{status}</span>
              <span className="font-mono text-xs leading-5 text-faint">{code}</span>
              <span className="col-start-2 text-muted">{desc}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section id="examples" title="Examples">
        <p className="eyebrow mt-4 !text-brand/80">curl</p>
        <Code>{REQUEST}</Code>
        <p className="eyebrow mt-8 !text-brand/80">JavaScript</p>
        <Code>{JS}</Code>
        <p className="mt-6 text-sm leading-6 text-muted">
          Want to run the lookups yourself? The engine behind my.tld is{" "}
          <a href={site.github} target="_blank" rel="noopener noreferrer" className={linkCls}>
            open source on GitHub
          </a>
          .
        </p>
      </Section>
    </main>
  );
}
