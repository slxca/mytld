import { clientIp } from "@/lib/client-ip";
import { registerClient } from "@/lib/oauth/clients";
import { OAuthError } from "@/lib/oauth/errors";
import { handle, noStoreJson, preflight, readJson } from "@/lib/oauth/http";
import { rateLimit } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

/**
 * Dynamic Client Registration (RFC 7591), for clients that don't support Client ID
 * Metadata Documents. Public clients only; nothing secret is issued.
 */
export function POST(req: Request): Promise<Response> {
  return handle(async () => {
    if (!(await rateLimit(`oauth-register:${clientIp(req.headers)}`, 10, 3600))) {
      throw new OAuthError("temporarily_unavailable", "Too many registrations. Try again later.", 429);
    }

    return noStoreJson(await registerClient(await readJson(req)), 201);
  });
}

export const OPTIONS = preflight;
