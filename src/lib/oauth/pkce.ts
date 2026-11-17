import { createHash, timingSafeEqual } from "node:crypto";

/**
 * PKCE (RFC 7636), S256 only. OAuth 2.1 and the MCP spec forbid "plain".
 * Pure module (no app imports), so it's unit-testable with plain `node --test`.
 */

/** 43–128 chars of [A-Z a-z 0-9 - . _ ~]. */
const VERIFIER = /^[A-Za-z0-9\-._~]{43,128}$/;

/** base64url of a SHA-256 digest: exactly 43 chars, no padding. */
const CHALLENGE = /^[A-Za-z0-9\-_]{43}$/;

export function isValidChallenge(challenge: string): boolean {
  return CHALLENGE.test(challenge);
}

export function challengeFor(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url");
}

/** Constant-time check that `verifier` hashes to `challenge`. */
export function verifyPkce(verifier: string, challenge: string): boolean {
  if (!VERIFIER.test(verifier) || !CHALLENGE.test(challenge)) {
    return false;
  }

  const expected = Buffer.from(challengeFor(verifier));
  const actual = Buffer.from(challenge);

  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
