/**
 * Redirect URI rules (OAuth 2.1, RFC 8252). Pure module.
 *
 *  - https URIs, or http on a loopback host (native apps like Claude Code).
 *  - Custom schemes ("cursor://…", "vscode://…") for desktop apps.
 *  - No fragments, no credentials.
 *  - Matching is exact, except that loopback URIs may use any port.
 */

const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** Schemes that could run code or read local files in a browser. */
const FORBIDDEN_SCHEMES = new Set(["javascript:", "data:", "file:", "vbscript:", "blob:", "about:"]);

export function isLoopback(url: URL): boolean {
  return url.protocol === "http:" && LOOPBACK.has(url.hostname);
}

/** Whether `raw` may be registered as a redirect URI at all. */
export function isAllowedRedirectUri(raw: string): boolean {
  let url: URL;

  try {
    url = new URL(raw);
  } catch {
    return false;
  }

  if (raw.length > 2000 || url.hash || url.username || url.password) {
    return false;
  }

  if (url.protocol === "https:" || isLoopback(url)) {
    return true;
  }

  if (url.protocol === "http:" || FORBIDDEN_SCHEMES.has(url.protocol)) {
    return false;
  }

  // Private-use scheme like "cursor:"; must look like a reverse-DNS or app name.
  return /^[a-z][a-z0-9+.-]*:$/.test(url.protocol);
}

/** Whether the requested URI matches one of the registered ones. */
export function matchRedirectUri(registered: readonly string[], requested: string): boolean {
  if (!isAllowedRedirectUri(requested)) {
    return false;
  }

  if (registered.includes(requested)) {
    return true;
  }

  const req = new URL(requested);

  if (!isLoopback(req)) {
    return false;
  }

  // RFC 8252 §7.3: the port of a loopback redirect is chosen at runtime.
  return registered.some((r) => {
    const reg = new URL(r);

    return isLoopback(reg) && reg.hostname === req.hostname && reg.pathname === req.pathname && reg.search === req.search;
  });
}
