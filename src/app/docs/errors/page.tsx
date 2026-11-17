import type { Metadata } from "next";
import { Code, DocPage, P, Section } from "@/components/docs/ui";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Errors · Docs",
  description: "Every error code of the my.tld API and what to do about it.",
};

const ERROR_BODY = `{
  "error": {
    "code": "invalid_tld",
    "message": "One or more TLDs are invalid or not supported.",
    "invalid": ["notatld"]
  }
}`;

export default async function ErrorDocs() {
  const { apiRateLimit } = await getSettings();

  const errors: [string, string, string][] = [
    ["400", "missing_parameter · invalid_domain · invalid_tld · too_many_tlds", "Bad input. Rejected before anything is charged."],
    ["401", "unauthorized", "Missing or invalid API key."],
    ["402", "insufficient_tokens", "Your balance is lower than the request's cost. Nothing is charged."],
    ["403", "forbidden · api_access_disabled", "The account is suspended, or API access was disabled for it."],
    ["404", "unknown_filter", "The path is not one of the filters."],
    ["429", "rate_limited", `More than ${apiRateLimit} requests per minute. Retry after the time in Retry-After.`],
    ["503", "api_disabled", "The API is temporarily switched off. Retry later."],
  ];

  return (
    <DocPage
      eyebrow="REST API"
      title="Errors"
      intro="Errors use normal HTTP status codes and a JSON body with a stable code you can switch on."
      toc={[
        ["shape", "Error shape"],
        ["codes", "Codes"],
      ]}
    >
      <Section id="shape" title="Error shape">
        <P>The message is for humans and may change. Use the code in your logic.</P>
        <Code>{ERROR_BODY}</Code>
      </Section>

      <Section id="codes" title="Codes">
        <div className="mt-4 divide-y divide-line border-y border-line text-sm">
          {errors.map(([status, code, desc]) => (
            <div key={status} className="grid grid-cols-[3.5rem_1fr] gap-x-4 gap-y-0.5 py-2.5">
              <span className="font-mono text-fg">{status}</span>
              <span className="font-mono text-xs leading-5 text-faint">{code}</span>
              <span className="col-start-2 text-muted">{desc}</span>
            </div>
          ))}
        </div>
      </Section>
    </DocPage>
  );
}
