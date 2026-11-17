import { authorize } from "@/lib/api/authenticate";
import { FILTERS, isFilter, runCheck } from "@/lib/api/check-service";
import { ApiError } from "@/lib/api/errors";

export const dynamic = "force-dynamic";

/**
 * Public API. A thin HTTP adapter; all logic lives in `@/lib/api`.
 *
 *   GET /api/v1/{filter}?domain=hello&tlds=com,dev,io
 *   Authorization: Bearer mytld_…
 *
 * {filter}: all | available | taken | unknown (which results are returned).
 */
export async function GET(req: Request, { params }: { params: Promise<{ filter: string }> }) {
  const { filter } = await params;

  try {
    if (!isFilter(filter)) {
      throw new ApiError({ status: 404, code: "unknown_filter", message: `Unknown filter. Use one of: ${FILTERS.join(", ")}.` });
    }

    const query = new URL(req.url).searchParams;

    if (query.getAll("domain").length > 1 || query.getAll("tlds").length > 1) {
      throw new ApiError({ status: 400, code: "invalid_domain", message: "Send ?domain and ?tlds only once." });
    }

    const caller = await authorize(req.headers, { source: "api", filter });
    const body = await runCheck(caller, { domain: query.get("domain"), tlds: query.get("tlds") }, filter, req.signal);

    return Response.json(body, {
      headers: {
        "Cache-Control": "no-store",
        "X-Tokens-Cost": String(body.cost),
        "X-Tokens-Remaining": String(body.remaining),
      },
    });
  } catch (err) {
    if (err instanceof ApiError) {
      return Response.json(err.toJSON(), { status: err.status, headers: { "Cache-Control": "no-store", ...err.headers } });
    }

    throw err;
  }
}
