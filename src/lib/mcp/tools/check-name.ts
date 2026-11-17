import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { parseQuery } from "@mytld/engine/domain";
import { TOP_TLDS } from "@mytld/engine/tlds";
import { z } from "zod";
import type { CheckBackend } from "../backend.ts";
import { filterSchema, reportShape, tldListSchema } from "./schemas.ts";
import { errorResult, guarded, reportResult } from "./tool-result.ts";

export function registerCheckName(server: McpServer, backend: CheckBackend): void {
  server.registerTool(
    "check_name",
    {
      title: "Check a name across TLDs",
      description:
        'Checks one name (e.g. "hello") across many TLDs in a single request. ' +
        `Defaults to the ${TOP_TLDS.length} most popular TLDs. Costs 1 token per TLD.`,
      inputSchema: {
        name: z.string().min(1).max(63).describe('Name without TLD, e.g. "hello". IDNs like "müller" work.'),
        tlds: tldListSchema.optional().describe(`TLDs without dot. Default: ${TOP_TLDS.join(", ")}.`),
        filter: filterSchema,
      },
      outputSchema: reportShape,
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
    },
    ({ name, tlds, filter }, { signal }) =>
      guarded(async () => {
        const parsed = parseQuery(name);

        if (!parsed || parsed.tld !== null) {
          return errorResult('Pass the name without TLD, e.g. "hello". For a full domain use check_domain.');
        }

        return reportResult(await backend.check({ name: parsed.name, tlds: tlds ?? [...TOP_TLDS], filter, signal }));
      }),
  );
}
