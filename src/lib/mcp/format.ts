import type { CheckedDomain, CheckReport } from "./backend.ts";

const LABEL: Record<CheckedDomain["status"], string> = {
  available: "available",
  taken: "taken",
  unknown: "unverified",
};

/**
 * A compact, model-friendly summary. Structured data goes into `structuredContent`;
 * this text is what clients without structured output show.
 */
export function formatReport(report: CheckReport): string {
  const lines = report.results.map((r) => `${r.domain}: ${LABEL[r.status]}`);

  if (!lines.length) {
    lines.push(report.filter === "all" ? "No results." : `No ${report.filter} domains.`);
  }

  if (report.cost !== undefined) {
    lines.push("", `Tokens used: ${report.cost}, remaining: ${report.remaining ?? "?"}`);
  }

  return lines.join("\n");
}
