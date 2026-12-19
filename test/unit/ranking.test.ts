import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { DomainResult } from "../../src/engine/core/domain.ts";
import { buildTldList, pickHeroDomain, rankRows } from "../../src/components/search/ranking.ts";

const result = (domain: string, status: DomainResult["status"]): DomainResult => ({ domain, status, verified: true, source: "dns" });

describe("buildTldList", () => {
  const base = { topTlds: ["com", "net", "org"], extendedTlds: ["xyz"] };

  it("puts the typed ending first, then .com and the visitor's country", () => {
    const list = buildTldList({ ...base, typedTld: "io", geoTld: "de", extended: false });
    assert.deepEqual(list, ["io", "com", "de", "net", "org"]);
  });

  it("does not repeat endings", () => {
    const list = buildTldList({ ...base, typedTld: "com", geoTld: "net", extended: false });
    assert.deepEqual(list, ["com", "net", "org"]);
  });

  it("appends the extended endings on demand", () => {
    const list = buildTldList({ ...base, typedTld: null, geoTld: null, extended: true });
    assert.deepEqual(list, ["com", "net", "org", "xyz"]);
  });
});

describe("rankRows", () => {
  it("orders typed ending, then country, then list order", () => {
    const rows = rankRows({ name: "x", tlds: ["com", "net", "de", "io"], results: new Map(), typedTld: "io", geoTld: "de" });
    assert.deepEqual(rows.map((r) => r.tld), ["io", "de", "com", "net"]);
  });

  it("returns nothing without a name", () => {
    assert.deepEqual(rankRows({ name: "", tlds: ["com"], results: new Map(), typedTld: null, geoTld: null }), []);
  });
});

describe("pickHeroDomain", () => {
  const rows = (...entries: [string, DomainResult["status"] | null][]) =>
    entries.map(([tld, status]) => ({ domain: `x.${tld}`, tld, result: status ? result(`x.${tld}`, status) : undefined }));

  it("uses the typed ending", () => {
    assert.equal(pickHeroDomain({ name: "x", typedTld: "io", rows: rows(["com", "available"]) }), "x.io");
  });

  it("picks the first available ending", () => {
    assert.equal(pickHeroDomain({ name: "x", typedTld: null, rows: rows(["com", "taken"], ["net", "available"]) }), "x.net");
  });

  it("waits on an ending that is still being checked", () => {
    assert.equal(pickHeroDomain({ name: "x", typedTld: null, rows: rows(["com", "taken"], ["net", null], ["org", "available"]) }), "x.net");
  });

  it("falls back to .com when everything is taken", () => {
    assert.equal(pickHeroDomain({ name: "x", typedTld: null, rows: rows(["com", "taken"], ["net", "taken"]) }), "x.com");
  });
});
