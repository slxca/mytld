import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ALL_TLDS, TOP_TLDS } from "@mytld/engine/tlds";
import { z } from "zod";
import type { CheckBackend } from "./backend.ts";
import { INSTRUCTIONS } from "./instructions.ts";
import { registerCheckDomain } from "./tools/check-domain.ts";
import { registerCheckName } from "./tools/check-name.ts";
import { registerListTlds } from "./tools/list-tlds.ts";
import { registerSuggestDomains } from "./tools/suggest-domains.ts";

/** Reported to clients on initialize. */
const VERSION = "1.0.0";

/**
 * Creates the my.tld MCP server with all tools, resources and prompts.
 * Connect it to any transport (stdio, Streamable HTTP, in-memory).
 */
export function createMytldMcpServer(backend: CheckBackend): McpServer {
  const server = new McpServer({ name: "mytld", title: "my.tld", version: VERSION, websiteUrl: "https://mytld.dev/mcp" }, { instructions: INSTRUCTIONS });

  /* ── tools ── */

  registerCheckName(server, backend);
  registerCheckDomain(server, backend);
  registerSuggestDomains(server, backend);
  registerListTlds(server);

  /* ── resources ── */

  server.registerResource(
    "tlds",
    "mytld://tlds",
    { title: "Supported TLDs", description: "Every domain ending my.tld can check, popular ones first.", mimeType: "application/json" },
    async (uri) => ({
      contents: [{ uri: uri.href, mimeType: "application/json", text: JSON.stringify({ popular: TOP_TLDS, all: ALL_TLDS }) }],
    }),
  );

  /* ── prompts ── */

  server.registerPrompt(
    "find_domain",
    {
      title: "Find a domain",
      description: "Find an available domain name for a project.",
      argsSchema: { project: z.string().describe("What the project is about.") },
    },
    ({ project }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text:
              `Find a short, memorable domain for this project: ${project}\n\n` +
              "Brainstorm a few names, then use suggest_domains or check_name to confirm availability. " +
              'Only recommend domains whose status is "available".',
          },
        },
      ],
    }),
  );

  return server;
}
