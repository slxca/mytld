import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { parseQuery } from "@mytld/engine/domain";
import { ALL_TLDS } from "@mytld/engine/tlds";
import { z } from "zod";
import type { CheckBackend } from "../backend.ts";
import { reportShape } from "./schemas.ts";
import { errorResult, guarded, reportResult } from "./tool-result.ts";

const SUPPORTED = new Set(ALL_TLDS);

export function registerCheckDomain(server: McpServer, backend: CheckBackend): void {
  server.registerTool(
    "check_domain",
    {
      title: "Check a domain",
      description:
        'Checks whether one full domain (e.g. "hello.dev") is available. ' +
        '"available" is only reported when the registry confirmed it. Costs 1 token.',
      inputSchema: {
        domain: z.string().min(3).max(253).describe('Full domain name, e.g. "hello.dev".'),
      },
      outputSchema: reportShape,
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
    },
    ({ domain }, { signal }) =>
      guarded(async () => {
        const parsed = parseQuery(domain);

        if (!parsed?.tld) {
          return errorResult('Pass a full domain including its TLD, e.g. "hello.dev". For a bare name use check_name.');
        }

        if (!SUPPORTED.has(parsed.tld)) {
          return errorResult(`.${parsed.tld} is not supported. Call list_tlds to see supported endings.`);
        }

        return reportResult(await backend.check({ name: parsed.name, tlds: [parsed.tld], filter: "all", signal }));
      }),
  );
}
