import { handle, preflight, readParams, CORS_HEADERS } from "@/lib/oauth/http";
import { revokeToken } from "@/lib/oauth/tokens";

export const dynamic = "force-dynamic";

/**
 * Token revocation (RFC 7009). Always answers 200, also for unknown tokens, so it
 * can't be used to probe which tokens exist. Revoking any token ends the whole grant.
 */
export function POST(req: Request): Promise<Response> {
  return handle(async () => {
    const { token } = await readParams(req);

    if (token) {
      await revokeToken(token);
    }

    return new Response(null, { status: 200, headers: { ...CORS_HEADERS, "Cache-Control": "no-store" } });
  });
}

export const OPTIONS = preflight;
