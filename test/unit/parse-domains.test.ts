import assert from "node:assert/strict";
import { test } from "node:test";
import { parseDomains } from "../../src/server/check/parse-domains.ts";

test("rejects malformed bodies", () => {
  assert.equal(parseDomains("not json"), null);
  assert.equal(parseDomains("{}"), null);
  assert.equal(parseDomains('{"domains":[]}'), null);
});

test("lower-cases, de-duplicates and drops invalid domains", () => {
  assert.deepEqual(parseDomains('{"domains":["Hello.com","hello.com","-bad-.com","x.notatld"]}'), ["hello.com"]);
});
