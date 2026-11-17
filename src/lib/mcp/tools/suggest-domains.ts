import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { isValidLabel, parseQuery } from "@mytld/engine/domain";
import { z } from "zod";
import type { CheckBackend, CheckedDomain } from "../backend.ts";
import { resultSchema, tldListSchema } from "./schemas.ts";
import { errorResult, guarded } from "./tool-result.ts";

const DEFAULT_TLDS = ["com", "io", "dev", "app", "ai"];

const PREFIXES = ["get", "try", "use", "go"];
const SUFFIXES = ["app", "hq", "labs", "io"];

/** Hard cap on lookups per call, so one prompt can't burn a large token balance. */
export const MAX_LOOKUPS = 60;

/**
 * Turns keywords into candidate names, most natural first:
 * "fast", "cars" → fastcars, fast-cars, getfastcars, fastcarsapp, …
 */
export function candidateNames(keywords: string[], limit: number): string[] {
  const words = keywords
    .map((k) => parseQuery(k.trim())?.name)
    .filter((w): w is string => !!w && parseQuery(w)?.tld === null);

  if (!words.length) {
    return [];
  }

  const joined = words.join("");
  const hyphenated = words.join("-");

  const candidates = [
    joined,
    ...(words.length > 1 ? [hyphenated] : []),
    ...PREFIXES.map((p) => p + joined),
    ...SUFFIXES.map((s) => joined + s),
    ...(words.length > 1 ? words : []),
  ];

  return [...new Set(candidates)].filter(isValidLabel).slice(0, limit);
}

export function registerSuggestDomains(server: McpServer, backend: CheckBackend): void {
  server.registerTool(
    "suggest_domains",
    {
      title: "Suggest available domains",
      description:
        "Builds name variations from keywords (joined, hyphenated, get…/…app) and returns only the ones a registry " +
        `confirmed available. Costs 1 token per checked domain (names × TLDs, at most ${MAX_LOOKUPS}).`,
      inputSchema: {
        keywords: z.array(z.string().min(1).max(30)).min(1).max(4).describe('Words describing the project, e.g. ["fast", "cars"].'),
        tlds: tldListSchema.optional().describe(`TLDs to try. Default: ${DEFAULT_TLDS.join(", ")}.`),
        names: z.number().int().min(1).max(12).default(6).describe("How many name variations to try."),
      },
      outputSchema: {
        checked: z.number().describe("Domains looked up."),
        available: z.array(resultSchema),
        cost: z.number().optional(),
        remaining: z.number().optional(),
      },
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
    },
    ({ keywords, tlds, names }, { signal }) =>
      guarded(async () => {
        const endings = tlds ?? DEFAULT_TLDS;
        const candidates = candidateNames(keywords, Math.min(names, Math.floor(MAX_LOOKUPS / endings.length)));

        if (!candidates.length) {
          return errorResult("No usable keywords. Use letters, digits or hyphens, e.g. [\"fast\", \"cars\"].");
        }

        const reports = await Promise.all(
          candidates.map((name) => backend.check({ name, tlds: endings, filter: "available", signal })),
        );

        const available: CheckedDomain[] = reports.flatMap((r) => r.results);
        const cost = sum(reports.map((r) => r.cost));
        const remaining = reports.map((r) => r.remaining).filter((n) => n !== undefined).sort((a, b) => a - b)[0];

        const lines = available.length ? available.map((r) => `${r.domain}: available`) : ["No confirmed available domains. Try other keywords or TLDs."];

        if (cost !== undefined) {
          lines.push("", `Tokens used: ${cost}, remaining: ${remaining ?? "?"}`);
        }

        return {
          content: [{ type: "text", text: lines.join("\n") }],
          structuredContent: { checked: candidates.length * endings.length, available, cost, remaining },
        };
      }),
  );
}

function sum(values: (number | undefined)[]): number | undefined {
  const known = values.filter((n): n is number => n !== undefined);
  return known.length ? known.reduce((a, b) => a + b, 0) : undefined;
}
