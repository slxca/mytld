import "server-only";
import { redis, redisReady } from "@/lib/redis";
import { cachedJSON } from "./cache";
import { keyedSemaphore } from "./limit";

type Bootstrap = Record<string, string>; // tld → base URL (with trailing slash)

let bootstrap: Bootstrap | null = null;
let loading: Promise<Bootstrap> | null = null;
let loadedAt = 0;

async function fetchBootstrap(): Promise<Bootstrap> {
  const res = await fetch("https://data.iana.org/rdap/dns.json", { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`IANA bootstrap ${res.status}`);
  const json = (await res.json()) as { services: [string[], string[]][] };
  const map: Bootstrap = {};
  for (const [tlds, urls] of json.services) {
    const url = urls.find((u) => u.startsWith("https://")) ?? urls[0];
    if (!url) continue;
    for (const t of tlds) map[t.toLowerCase()] = url.endsWith("/") ? url : url + "/";
  }
  return map;
}

export async function getRdapBootstrap(): Promise<Bootstrap> {
  if (bootstrap && Date.now() - loadedAt < 24 * 3600_000) return bootstrap;
  loading ??= cachedJSON("rdap:bootstrap:v1", 24 * 3600, fetchBootstrap)
    .then((b) => {
      bootstrap = b;
      loadedAt = Date.now();
      return b;
    })
    .finally(() => (loading = null));
  return bootstrap ?? loading;
}

/** Registries with working RDAP that are missing from the IANA bootstrap. */
const OVERRIDES: Record<string, string> = {
  de: "https://rdap.denic.de/",
  ch: "https://rdap.nic.ch/",
  li: "https://rdap.nic.ch/",
};

export async function rdapBase(tld: string): Promise<string | null> {
  if (OVERRIDES[tld]) return OVERRIDES[tld];
  try {
    return (await getRdapBootstrap())[tld] ?? null;
  } catch {
    return null;
  }
}

/*
 * Registry back-ends share one RDAP host across many TLDs (Identity Digital alone runs
 * ~270 of ours, Google ~40). Guards that keep us a good citizen and latency bounded:
 *   1. concurrency cap per host
 *   2. adaptive pacing per host: starts at RDAP_RPS, halves on every 429, recovers slowly
 *      on success. If the queue would delay a request > MAX_WAIT we skip RDAP for it.
 *   3. 429 without Retry-After → slow down and retry once.
 *      429 with a long Retry-After → honour it for the host (shared via Redis).
 */
const perHost = keyedSemaphore(Number(process.env.RDAP_PER_HOST ?? 6));
const MAX_RPS = Number(process.env.RDAP_RPS ?? 8);
const MAX_WAIT = 4000;
const rps = new Map<string, number>();
const nextSlot = new Map<string, number>();
const coolUntil = new Map<string, number>();
const coolChecked = new Map<string, number>();

function takeSlot(host: string): number | null {
  const now = Date.now();
  const slot = Math.max(now, nextSlot.get(host) ?? 0);
  if (slot - now > MAX_WAIT) return null;
  nextSlot.set(host, slot + 1000 / (rps.get(host) ?? MAX_RPS));
  return slot - now;
}

function slowDown(host: string) {
  rps.set(host, Math.max(1, (rps.get(host) ?? MAX_RPS) / 2));
  // Push the queue back so in-flight bursts don't immediately hit the limit again.
  nextSlot.set(host, Math.max(nextSlot.get(host) ?? 0, Date.now() + 1000));
}

function speedUp(host: string) {
  const cur = rps.get(host);
  if (cur !== undefined && cur < MAX_RPS) rps.set(host, Math.min(MAX_RPS, cur + 0.25));
}

async function isCooling(host: string): Promise<boolean> {
  const now = Date.now();
  if ((coolUntil.get(host) ?? 0) > now) return true;
  if (redis && redisReady() && (coolChecked.get(host) ?? 0) < now - 60_000) {
    coolChecked.set(host, now);
    try {
      const ttl = await redis.pttl(`rdap:cool:${host}`);
      if (ttl > 0) {
        coolUntil.set(host, now + ttl);
        return true;
      }
    } catch {}
  }
  return false;
}

function coolDown(host: string, sec: number) {
  sec = Math.min(sec, 86_400);
  coolUntil.set(host, Date.now() + sec * 1000);
  if (redis && redisReady()) redis.set(`rdap:cool:${host}`, "1", "EX", sec).catch(() => {});
}

export type RdapAnswer = "available" | "taken" | "unknown";
type Attempt = RdapAnswer | "retry";

async function attempt(host: string, url: string, signal?: AbortSignal): Promise<Attempt> {
  if (await isCooling(host)) return "unknown";
  const wait = takeSlot(host);
  if (wait === null) return "unknown";
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  return perHost(host).run(async () => {
    if (signal?.aborted || (coolUntil.get(host) ?? 0) > Date.now()) return "unknown";
    try {
      const res = await fetch(url, {
        headers: { accept: "application/rdap+json" },
        redirect: "follow",
        signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(4000)]) : AbortSignal.timeout(4000),
      });
      // Release the body so the keep-alive socket is reused.
      res.body?.cancel().catch(() => {});
      if (res.status === 404) return speedUp(host), "available";
      if (res.ok) return speedUp(host), "taken";
      if (res.status === 429) {
        slowDown(host);
        const ra = Number(res.headers.get("retry-after"));
        if (ra > 3) {
          coolDown(host, ra);
          return "unknown";
        }
        return "retry";
      }
      return "unknown"; // 400 (unsupported), 5xx
    } catch {
      return "unknown";
    }
  });
}

export async function rdapCheck(base: string, domain: string, signal?: AbortSignal): Promise<RdapAnswer> {
  const host = new URL(base).host;
  const url = `${base}domain/${domain}`;
  const first = await attempt(host, url, signal);
  if (first !== "retry") return first;
  const second = await attempt(host, url, signal);
  return second === "retry" ? "unknown" : second;
}
