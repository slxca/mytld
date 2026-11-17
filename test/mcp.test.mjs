import assert from "node:assert/strict";
import { test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { BackendError } from "../src/lib/mcp/backend.ts";
import { createMytldMcpServer } from "../src/lib/mcp/server.ts";
import { candidateNames } from "../src/lib/mcp/tools/suggest-domains.ts";

/* ── helpers ── */

/** Backend that answers from a fixed table and records every request. */
function fakeBackend(table = {}, { cost = false } = {}) {
  const calls = [];

  return {
    calls,

    async check({ name, tlds, filter }) {
      calls.push({ name, tlds, filter });

      const results = tlds
        .map((tld) => ({ domain: `${name}.${tld}`, tld, status: table[`${name}.${tld}`] ?? "taken", verified: true, source: "rdap" }))
        .filter((r) => filter === "all" || r.status === filter);

      return cost ? { name, filter, results, cost: tlds.length, remaining: 100 - tlds.length } : { name, filter, results };
    },
  };
}

async function connect(backend) {
  const server = createMytldMcpServer(backend);
  const client = new Client({ name: "test", version: "0.0.0" });
  const [a, b] = InMemoryTransport.createLinkedPair();

  await Promise.all([server.connect(a), client.connect(b)]);

  return client;
}

/* ── server ── */

test("lists all tools, the tlds resource and the find_domain prompt", async () => {
  const client = await connect(fakeBackend());

  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), ["check_domain", "check_name", "list_tlds", "suggest_domains"]);
  assert.ok(tools.every((t) => t.annotations?.readOnlyHint && t.outputSchema));

  const { resources } = await client.listResources();
  assert.deepEqual(resources.map((r) => r.uri), ["mytld://tlds"]);

  const { prompts } = await client.listPrompts();
  assert.deepEqual(prompts.map((p) => p.name), ["find_domain"]);

  assert.match(client.getInstructions(), /unverified/);
});

test("check_name passes name, tlds and filter to the backend", async () => {
  const backend = fakeBackend({ "hello.dev": "available" });
  const client = await connect(backend);

  const res = await client.callTool({ name: "check_name", arguments: { name: "Hello", tlds: [".DEV", "com", "dev"], filter: "available" } });

  assert.deepEqual(backend.calls, [{ name: "hello", tlds: ["dev", "com"], filter: "available" }]);
  assert.equal(res.structuredContent.results.length, 1);
  assert.match(res.content[0].text, /hello\.dev: available/);
});

test("check_name defaults to the top TLDs", async () => {
  const backend = fakeBackend();
  const client = await connect(backend);

  await client.callTool({ name: "check_name", arguments: { name: "hello" } });

  assert.ok(backend.calls[0].tlds.includes("com"));
  assert.ok(backend.calls[0].tlds.length >= 20);
});

test("unknown status is shown as unverified, never as free", async () => {
  const client = await connect(fakeBackend({ "hello.de": "unknown" }));

  const res = await client.callTool({ name: "check_domain", arguments: { domain: "hello.de" } });

  assert.equal(res.content[0].text.trim(), "hello.de: unverified");
});

test("input errors come back as tool errors", async () => {
  const client = await connect(fakeBackend());

  const bare = await client.callTool({ name: "check_domain", arguments: { domain: "hello" } });
  assert.equal(bare.isError, true);
  assert.match(bare.content[0].text, /check_name/);

  const unsupported = await client.callTool({ name: "check_name", arguments: { name: "hello", tlds: ["notatld"] } });
  assert.equal(unsupported.isError, true);
});

test("backend errors (e.g. no tokens) come back as tool errors", async () => {
  const client = await connect({
    mode: "hosted",
    check: async () => {
      throw new BackendError("insufficient_tokens", "This request needs 25 tokens, you have 3.");
    },
  });

  const res = await client.callTool({ name: "check_name", arguments: { name: "hello" } });

  assert.equal(res.isError, true);
  assert.match(res.content[0].text, /25 tokens.*insufficient_tokens/);
});

test("suggest_domains returns only available names and reports cost", async () => {
  const backend = fakeBackend({ "getfastcars.dev": "available", "fastcars.io": "unknown" }, { cost: true });
  const client = await connect(backend);

  const res = await client.callTool({ name: "suggest_domains", arguments: { keywords: ["fast", "cars"], tlds: ["io", "dev"], names: 3 } });

  assert.deepEqual(res.structuredContent.available.map((r) => r.domain), ["getfastcars.dev"]);
  assert.equal(res.structuredContent.checked, 6);
  assert.equal(res.structuredContent.cost, 6);
  assert.ok(backend.calls.every((c) => c.filter === "available"));
});

test("list_tlds filters without touching the backend", async () => {
  const backend = fakeBackend();
  const client = await connect(backend);

  const res = await client.callTool({ name: "list_tlds", arguments: { query: ".app" } });

  assert.ok(res.structuredContent.tlds.includes("app"));
  assert.ok(res.structuredContent.tlds.every((t) => t.includes("app")));
  assert.equal(backend.calls.length, 0);
});

/* ── candidates ── */

test("candidateNames builds natural variations first", () => {
  assert.deepEqual(candidateNames(["fast", "cars"], 4), ["fastcars", "fast-cars", "getfastcars", "tryfastcars"]);
  assert.deepEqual(candidateNames(["hello"], 2), ["hello", "gethello"]);
  assert.deepEqual(candidateNames(["!!!"], 5), []);
});

/* ── hosted backend ── */
