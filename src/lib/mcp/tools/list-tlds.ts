import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ALL_TLDS, TOP_TLDS } from "@mytld/engine/tlds";
import { z } from "zod";

export function registerListTlds(server: McpServer): void {
  server.registerTool(
    "list_tlds",
    {
      title: "List supported TLDs",
      description: "Lists the domain endings my.tld can check. Free, no lookups.",
      inputSchema: {
        query: z.string().max(30).optional().describe('Only TLDs containing this text, e.g. "app".'),
      },
      outputSchema: {
        popular: z.array(z.string()),
        tlds: z.array(z.string()),
        count: z.number(),
      },
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
    },
    async ({ query }) => {
      const needle = query?.trim().toLowerCase().replace(/^\./, "");
      const tlds = needle ? ALL_TLDS.filter((t) => t.includes(needle)) : [...ALL_TLDS];

      return {
        content: [{ type: "text", text: `${tlds.length} TLDs: ${tlds.join(", ") || "none"}` }],
        structuredContent: { popular: [...TOP_TLDS], tlds, count: tlds.length },
      };
    },
  );
}
