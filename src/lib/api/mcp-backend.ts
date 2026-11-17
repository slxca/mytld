import "server-only";
import { BackendError, type CheckBackend } from "@mytld/mcp";
import type { ApiCaller } from "./authenticate";
import { runCheck } from "./check-service";
import { ApiError } from "./errors";

/**
 * The backend behind https://mytld.dev/mcp. Calls the API core in-process
 * (no HTTP round trip), so tokens, limits and logging are exactly the API's.
 */
export function serviceBackend(caller: ApiCaller): CheckBackend {
  return {
    mode: "hosted",

    async check({ name, tlds, filter, signal }) {
      try {
        const res = await runCheck(caller, { domain: name, tlds: tlds.join(",") }, filter, signal);

        return { name: res.domain, filter: res.filter, results: res.results, cost: res.cost, remaining: res.remaining };
      } catch (err) {
        if (err instanceof ApiError) {
          throw new BackendError(err.code, err.message);
        }

        throw err;
      }
    },
  };
}
