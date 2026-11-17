import "server-only";
import { ISSUER, RESOURCE, SCOPE_CHECK, SCOPES_SUPPORTED } from "./config";
import { getClient, type OAuthClient } from "./clients";
import { OAuthError } from "./errors";
import { isValidChallenge } from "./pkce";
import { matchRedirectUri } from "./redirect";

/**
 * Validates an authorization request (RFC 6749 §4.1.1 + PKCE + RFC 8707).
 *
 * Errors come in two kinds (RFC 6749 §4.1.2.1):
 *  - client_id or redirect_uri are bad → we must NOT redirect; show an error page.
 *  - anything else → redirect back to the client with ?error=…
 */

export interface AuthorizeRequest {
  client: OAuthClient;
  redirectUri: string;
  codeChallenge: string;
  state: string | null;
  scope: string;
  resource: string;
}

export class AuthorizePageError extends Error {}

export class AuthorizeRedirectError extends Error {
  constructor(
    readonly redirectTo: string,
    message: string,
  ) {
    super(message);
  }
}

type Params = Record<string, string | string[] | undefined>;

const one = (params: Params, name: string): string | null => {
  const v = params[name];

  return typeof v === "string" && v ? v : null;
};

export async function parseAuthorizeRequest(params: Params): Promise<AuthorizeRequest> {
  /* ── client + redirect: errors here are shown, never redirected ── */

  const clientId = one(params, "client_id");
  const redirectUri = one(params, "redirect_uri");

  if (!clientId || !redirectUri) {
    throw new AuthorizePageError("The app sent an incomplete sign-in request (client_id or redirect_uri is missing).");
  }

  let client: OAuthClient;

  try {
    client = await getClient(clientId);
  } catch (err) {
    throw new AuthorizePageError(err instanceof OAuthError ? err.message : "Unknown app.");
  }

  if (!matchRedirectUri(client.redirectUris, redirectUri)) {
    throw new AuthorizePageError("The app's redirect address isn't registered. For your safety, sign-in was stopped.");
  }

  /* ── everything else: redirect back with an error ── */

  const state = one(params, "state");
  const fail = (code: string, description: string) => new AuthorizeRedirectError(errorRedirect(redirectUri, state, code, description), description);

  if (one(params, "response_type") !== "code") {
    throw fail("unsupported_response_type", "Only response_type=code is supported.");
  }

  const codeChallenge = one(params, "code_challenge");

  if (one(params, "code_challenge_method") !== "S256" || !codeChallenge || !isValidChallenge(codeChallenge)) {
    throw fail("invalid_request", "PKCE with code_challenge_method=S256 is required.");
  }

  const resource = one(params, "resource") ?? RESOURCE;

  if (resource !== RESOURCE) {
    throw fail("invalid_target", `The only resource is ${RESOURCE}.`);
  }

  const requested = (one(params, "scope") ?? SCOPE_CHECK).split(" ").filter(Boolean);

  if (requested.some((s) => !(SCOPES_SUPPORTED as readonly string[]).includes(s))) {
    throw fail("invalid_scope", `Supported scopes: ${SCOPES_SUPPORTED.join(" ")}.`);
  }

  return { client, redirectUri, codeChallenge, state, scope: SCOPE_CHECK, resource };
}

/** Builds the redirect back to the client (RFC 9207 adds `iss`). */
export function successRedirect(redirectUri: string, code: string, state: string | null): string {
  const url = new URL(redirectUri);

  url.searchParams.set("code", code);
  if (state) url.searchParams.set("state", state);
  url.searchParams.set("iss", ISSUER);

  return url.toString();
}

export function errorRedirect(redirectUri: string, state: string | null, error: string, description?: string): string {
  const url = new URL(redirectUri);

  url.searchParams.set("error", error);
  if (description) url.searchParams.set("error_description", description);
  if (state) url.searchParams.set("state", state);
  url.searchParams.set("iss", ISSUER);

  return url.toString();
}
