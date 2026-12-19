/** Limits of `POST /api/check`. Tunable via environment variables, see docs/configuration.md. */

/** Largest accepted request body in bytes. */
export const MAX_BODY_BYTES = 32_768;

/** Most domains one request may contain. */
export const MAX_DOMAINS = 800;

/** Window of both rate limits, in seconds. */
export const WINDOW_SECONDS = 60;

/** Requests per minute and IP. */
export const REQUEST_LIMIT = Number(process.env.CHECK_RATE_LIMIT ?? 60);

/** Domains per minute and IP. Each one can cost a registry request, so requests alone are not a limit. */
export const DOMAIN_LIMIT = Number(process.env.CHECK_DOMAIN_LIMIT ?? 1500);
