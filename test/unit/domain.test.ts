import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isValidDomain, parseQuery, tldOf } from "../../src/engine/core/domain.ts";

describe("parseQuery", () => {
  it("splits name and ending", () => {
    assert.deepEqual(parseQuery("nordlicht.de"), { name: "nordlicht", tld: "de" });
  });

  it("returns no ending for a bare name", () => {
    assert.deepEqual(parseQuery("nordlicht"), { name: "nordlicht", tld: null });
  });

  it("strips scheme, www, path and case", () => {
    assert.deepEqual(parseQuery("https://www.Nordlicht.io/about?x=1"), { name: "nordlicht", tld: "io" });
  });

  it("rejects invalid labels", () => {
    assert.equal(parseQuery("-bad-"), null);
    assert.equal(parseQuery(""), null);
  });
});

describe("isValidDomain", () => {
  it("accepts label.tld", () => {
    assert.equal(isValidDomain("example.com"), true);
  });

  it("rejects subdomains, missing endings and bad labels", () => {
    assert.equal(isValidDomain("a.b.com"), false);
    assert.equal(isValidDomain("example"), false);
    assert.equal(isValidDomain("-x.com"), false);
  });
});

describe("tldOf", () => {
  it("returns everything after the first dot", () => {
    assert.equal(tldOf("example.com"), "com");
  });
});
