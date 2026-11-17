import { clientIp } from "@/lib/client-ip";
import { getClient } from "@/lib/oauth/clients";
import { OAuthError } from "@/lib/oauth/errors";
import { handle, noStoreJson, preflight, readParams } from "@/lib/oauth/http";
import { exchangeCode, refreshTokens } from "@/lib/oauth/tokens";
import { rateLimit } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

/**
 * Token endpoint (RFC 6749 §3.2, OAuth 2.1).
 *
 *   grant_type=authorization_code  code, redirect_uri, client_id, code_verifier, resource?
 *   grant_type=refresh_token       refresh_token, client_id, resource?
 */
export function POST(req: Request): Promise<Response> {
  return handle(async () => {
    if (!(await rateLimit(`oauth-token:${clientIp(req.headers)}`, 60, 60))) {
      throw new OAuthError("temporarily_unavailable", "Too many requests.", 429);
    }

    const p = await readParams(req);
    const client = await getClient(required(p, "client_id"));
    const resource = p.resource ?? null;

    switch (p.grant_type) {
      case "authorization_code":
        return noStoreJson(
          await exchangeCode({
            code: required(p, "code"),
            clientId: client.id,
            redirectUri: required(p, "redirect_uri"),
            codeVerifier: required(p, "code_verifier"),
            resource,
          }),
        );

      case "refresh_token":
        return noStoreJson(await refreshTokens({ refreshToken: required(p, "refresh_token"), clientId: client.id, resource }));

      default:
        throw new OAuthError("unsupported_grant_type", "Use authorization_code or refresh_token.");
    }
  });
}

function required(params: Record<string, string>, name: string): string {
  const value = params[name];

  if (!value) {
    throw new OAuthError("invalid_request", `Missing ${name}.`);
  }

  return value;
}

export const OPTIONS = preflight;
