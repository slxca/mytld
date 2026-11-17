/**
 * Unit tests for the pure OAuth helpers. Node runs the .ts sources directly
 * (type stripping), so no build step:  pnpm test
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { challengeFor, isValidChallenge, verifyPkce } from "../src/lib/oauth/pkce.ts";
import { isAllowedRedirectUri, matchRedirectUri } from "../src/lib/oauth/redirect.ts";
import { isPublicAddress } from "../src/lib/oauth/ssrf.ts";

/* ── PKCE ── */

// RFC 7636, Appendix B.
const RFC_VERIFIER = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";
const RFC_CHALLENGE = "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM";

test("PKCE: matches the RFC 7636 example", () => {
  assert.equal(challengeFor(RFC_VERIFIER), RFC_CHALLENGE);
  assert.equal(verifyPkce(RFC_VERIFIER, RFC_CHALLENGE), true);
});

test("PKCE: rejects wrong, short and malformed verifiers", () => {
  assert.equal(verifyPkce(`${RFC_VERIFIER.slice(0, -1)}x`, RFC_CHALLENGE), false);
  assert.equal(verifyPkce("too-short", challengeFor("too-short")), false);
  assert.equal(verifyPkce(`${RFC_VERIFIER} `, RFC_CHALLENGE), false);
  assert.equal(verifyPkce(RFC_VERIFIER, "plain-is-not-allowed"), false);
});

test("PKCE: challenge format", () => {
  assert.equal(isValidChallenge(RFC_CHALLENGE), true);
  assert.equal(isValidChallenge(`${RFC_CHALLENGE}=`), false);
  assert.equal(isValidChallenge(RFC_VERIFIER.slice(0, 20)), false);
});

/* ── redirect URIs ── */

test("redirect: allows https, loopback http and app schemes", () => {
  for (const uri of [
    "https://claude.ai/api/mcp/auth_callback",
    "http://localhost:33418/callback",
    "http://127.0.0.1/callback",
    "http://[::1]:8080/cb",
    "cursor://anysphere.cursor-mcp/oauth/callback",
    "vscode://vscode.github-authentication/did-authenticate",
  ]) {
    assert.equal(isAllowedRedirectUri(uri), true, uri);
  }
});

test("redirect: rejects plain http, dangerous schemes, fragments and credentials", () => {
  for (const uri of [
    "http://example.com/cb",
    "javascript:alert(1)",
    "data:text/html,hi",
    "file:///etc/passwd",
    "https://example.com/cb#frag",
    "https://user:pw@example.com/cb",
    "not a url",
  ]) {
    assert.equal(isAllowedRedirectUri(uri), false, uri);
  }
});

test("redirect: exact match, except loopback ports", () => {
  const registered = ["https://app.example/cb", "http://localhost:1234/callback"];

  assert.equal(matchRedirectUri(registered, "https://app.example/cb"), true);
  assert.equal(matchRedirectUri(registered, "https://app.example/cb/"), false);
  assert.equal(matchRedirectUri(registered, "https://app.example/cb?x=1"), false);

  assert.equal(matchRedirectUri(registered, "http://localhost:59999/callback"), true);
  assert.equal(matchRedirectUri(registered, "http://localhost:59999/other"), false);
  assert.equal(matchRedirectUri(registered, "http://127.0.0.1:59999/callback"), false);
});

/* ── SSRF ── */

test("ssrf: public addresses pass", () => {
  for (const ip of ["1.1.1.1", "8.8.8.8", "142.250.185.78", "2606:4700:4700::1111"]) {
    assert.equal(isPublicAddress(ip), true, ip);
  }
});

test("ssrf: private, loopback, link-local, metadata and mapped addresses fail", () => {
  for (const ip of [
    "127.0.0.1",
    "10.0.0.5",
    "172.16.0.1",
    "172.31.255.255",
    "192.168.1.1",
    "169.254.169.254",
    "100.64.0.1",
    "0.0.0.0",
    "224.0.0.1",
    "::1",
    "::",
    "fd00::1",
    "fe80::1",
    "::ffff:10.0.0.1",
    "::ffff:127.0.0.1",
    "not-an-ip",
  ]) {
    assert.equal(isPublicAddress(ip), false, ip);
  }
});
