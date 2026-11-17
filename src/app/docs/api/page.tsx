import type { Metadata } from "next";
import Link from "next/link";
import { Playground } from "@/components/docs/playground";
import { BASE, Code, DefList, DocPage, Endpoint, Label, linkCls, P, Section } from "@/components/docs/ui";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Check domains · Docs",
  description: "GET /api/v1/{filter}: parameters, response fields, examples and a live playground for the my.tld API.",
};

const FILTERS: [string, string][] = [
  ["all", "Every checked domain."],
  ["available", "Only domains the registry confirmed as available."],
  ["taken", "Only registered domains."],
  ["unknown", "Only domains the registry gave no answer for. Not proof that they are free."],
];

const FIELDS: [string, string][] = [
  ["domain", "The checked name, in ASCII (punycode for internationalized names)."],
  ["filter", "The filter from the path."],
  ["cost", "Tokens this request used: one per unique ending."],
  ["remaining", "Your token balance after this request."],
  ["count", "Number of entries in results."],
  ["results[].status", "available, taken or unknown."],
  ["results[].verified", "true when a registry (or a DNS delegation) confirmed the status."],
  ["results[].source", "Where the answer came from: dns, rdap, whois or cache."],
];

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

const JS = `const res = await fetch(
  "${BASE}/api/v1/available?domain=hello&tlds=com,dev,io",
  { headers: { Authorization: \`Bearer \${process.env.MYTLD_API_KEY}\` } },
);
const { results, remaining } = await res.json();`;

const PY = `import os, requests

res = requests.get(
    "${BASE}/api/v1/available",
    params={"domain": "hello", "tlds": "com,dev,io"},
    headers={"Authorization": f"Bearer {os.environ['MYTLD_API_KEY']}"},
)
print(res.json()["results"])`;

export default async function ApiDocs() {
  const { maxTldsPerRequest } = await getSettings();

  return (
    <DocPage
      eyebrow="REST API"
      title="Check domains"
      intro="One endpoint checks one name across many endings. The path picks which results come back."
      toc={[
        ["endpoint", "Endpoint"],
        ["parameters", "Parameters"],
        ["response", "Response"],
        ["playground", "Playground"],
        ["examples", "Examples"],
      ]}
    >
      <Section id="endpoint" title="Endpoint">
        <Endpoint>
          /api/v1/<span className="text-brand">{"{filter}"}</span>?domain=<span className="text-brand">{"{name}"}</span>&amp;tlds=
          <span className="text-brand">{"{tld,tld,…}"}</span>
        </Endpoint>
        <Label>Path filters</Label>
        <DefList
          rows={FILTERS.map(([name, desc]) => [
            <>
              /api/v1/<span className="text-brand">{name}</span>
            </>,
            desc,
          ])}
        />
      </Section>

      <Section id="parameters" title="Parameters">
        <DefList
          rows={[
            [
              <>
                domain <span className="text-xs text-brand/80">required</span>
              </>,
              'The name without an ending, e.g. "hello". Internationalized names like "müller" work too.',
            ],
            [
              <>
                tlds <span className="text-xs text-brand/80">required</span>
              </>,
              <>
                Comma-separated endings, e.g. &quot;com,dev,io&quot;. Up to {maxTldsPerRequest} per request.{" "}
                <Link href="/tlds" className={linkCls}>
                  Supported endings
                </Link>
              </>,
            ],
          ]}
        />
        <P>
          Send the header <span className="font-mono text-fg">Authorization: Bearer mytld_…</span>. See{" "}
          <Link href="/docs/authentication" className={linkCls}>
            Authentication
          </Link>
          .
        </P>
      </Section>

      <Section id="response" title="Response">
        <Code>{RESPONSE}</Code>
        <DefList rows={FIELDS} />
      </Section>

      <Section id="playground" title="Playground">
        <P>
          Paste your key and send a real request. No key yet?{" "}
          <Link href="/dashboard/api" className={linkCls}>
            Create one
          </Link>
          .
        </P>
        <Playground base={BASE} />
      </Section>

      <Section id="examples" title="Examples">
        <Label>JavaScript</Label>
        <Code>{JS}</Code>
        <Label>Python</Label>
        <Code>{PY}</Code>
      </Section>
    </DocPage>
  );
}
