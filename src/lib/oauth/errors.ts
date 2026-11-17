/** OAuth error codes used by our endpoints (RFC 6749 §5.2, RFC 7591 §3.2.2, RFC 6750 §3.1). */
export type OAuthErrorCode =
  | "invalid_request"
  | "invalid_client"
  | "invalid_grant"
  | "unauthorized_client"
  | "unsupported_grant_type"
  | "unsupported_response_type"
  | "invalid_scope"
  | "invalid_target"
  | "access_denied"
  | "invalid_redirect_uri"
  | "invalid_client_metadata"
  | "invalid_token"
  | "insufficient_scope"
  | "temporarily_unavailable";

export class OAuthError extends Error {
  readonly code: OAuthErrorCode;
  readonly status: number;

  constructor(code: OAuthErrorCode, description: string, status = 400) {
    super(description);

    this.name = "OAuthError";
    this.code = code;
    this.status = status;
  }

  toJSON() {
    return { error: this.code, error_description: this.message };
  }

  /** JSON response with the no-store headers RFC 6749 requires for token responses. */
  toResponse(headers: Record<string, string> = {}): Response {
    return Response.json(this.toJSON(), { status: this.status, headers: { "Cache-Control": "no-store", Pragma: "no-cache", ...headers } });
  }
}
