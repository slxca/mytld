import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { BackendError, type CheckReport } from "../backend.ts";
import { formatReport } from "../format.ts";

/** A successful check as text + structured content. */
export function reportResult(report: CheckReport): CallToolResult {
  return {
    content: [{ type: "text", text: formatReport(report) }],
    structuredContent: { ...report },
  };
}

/**
 * Errors the model can act on (bad input, no tokens, rate limit) come back as tool
 * results with `isError`, not as protocol errors, so the model can read and react.
 */
export function errorResult(message: string): CallToolResult {
  return { isError: true, content: [{ type: "text", text: message }] };
}

/** Runs a tool body and turns expected failures into {@link errorResult}. */
export async function guarded(body: () => Promise<CallToolResult>): Promise<CallToolResult> {
  try {
    return await body();
  } catch (err) {
    if (err instanceof BackendError) {
      return errorResult(`${err.message} (${err.code})`);
    }

    throw err;
  }
}
