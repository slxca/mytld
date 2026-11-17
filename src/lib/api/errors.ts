/**
 * Errors of the public check API.
 *
 * They're transport-agnostic: the HTTP route turns them into JSON responses, the MCP
 * endpoint into tool errors. Messages are written for humans and LLMs alike.
 */

export type ApiErrorCode =
  | "unknown_filter"
  | "api_disabled"
  | "rate_limited"
  | "unauthorized"
  | "forbidden"
  | "api_access_disabled"
  | "missing_parameter"
  | "invalid_domain"
  | "invalid_tld"
  | "too_many_tlds"
  | "insufficient_tokens"
  | "insufficient_scope";

export interface ApiErrorInit {
  status: number;
  code: ApiErrorCode;
  message: string;

  /** Extra fields merged into the error body, e.g. `{ invalid: [...] }`. */
  extra?: Record<string, unknown>;

  /** Extra HTTP headers, e.g. `Retry-After`. */
  headers?: Record<string, string>;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly extra: Record<string, unknown>;
  readonly headers: Record<string, string>;

  constructor({ status, code, message, extra = {}, headers = {} }: ApiErrorInit) {
    super(message);

    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.extra = extra;
    this.headers = headers;
  }

  /** The JSON body the HTTP API returns. */
  toJSON() {
    return { error: { code: this.code, message: this.message, ...this.extra } };
  }
}
