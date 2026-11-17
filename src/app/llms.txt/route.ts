import { site } from "@/lib/site";
import { ALL_TLDS } from "@/lib/tlds";

export const dynamic = "force-static";

/** https://llmstxt.org: a short map of the site for language models and agents. */
export function GET(): Response {
  const base = site.url.replace(/\/$/, "");

  const body = `# ${site.name}

> Domain availability checker for ${ALL_TLDS.length}+ TLDs. Live DNS with registry (RDAP/WHOIS) verification: a name is only reported as available after the registry confirmed it.

## For AI agents

- [MCP server](${base}/mcp): Model Context Protocol server. Remote endpoint ${base}/mcp (Streamable HTTP, Bearer API key) or \`npx -y @mytld/mcp\` (self-hosted, no key).
- [API docs](${base}/docs): REST API, GET /api/v1/{filter}?domain=hello&tlds=com,dev with a Bearer key. One token per checked TLD.

## Reference

- [Supported TLDs](${base}/tlds)
- [Changelog](${base}/changelog)
- [MCP server source](https://github.com/my-tld/mytld-mcp)
- [Lookup engine source](https://github.com/my-tld/mytld-engine)
`;

  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
