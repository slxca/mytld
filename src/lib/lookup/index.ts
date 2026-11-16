import "server-only";
import { type DomainResult, type LookupSource, tldOf } from "@/lib/domain";
import { getMany, put } from "./cache";
import { dnsCheck } from "./dns";
import { rdapBase, rdapCheck } from "./rdap";
import { whoisCheck } from "./whois";

/**
 * Lookup pipeline (per domain, all domains run concurrently):
 *
 *  1. Cache (L1 memory → Redis MGET, one round-trip for the whole batch).
 *  2. DNS NS query via c-ares (~10–40 ms).
 *       NS present → TAKEN (definitive, done).
 *       NXDOMAIN / error → step 3. Missing DNS does NOT mean free (on-hold, parked,
 *       reserved names have no delegation), so nothing is reported as available yet.
 *  3. Authoritative check: RDAP (IANA bootstrap) → WHOIS fallback for TLDs without RDAP.
 *       Catches registered-but-undelegated domains (serverHold, no NS) and reserved names.
 *
 * "Available" is only ever reported after a registry said so. If no registry answers,
 * the result is "unknown" (with noDns=true when DNS had no delegation).
 */

type Emit = (r: DomainResult) => void;
type Verdict = { status: "available" | "taken" | "unknown"; source: LookupSource };

const inflight = new Map<string, Promise<Verdict>>();

async function authoritative(domain: string, signal?: AbortSignal): Promise<Verdict> {
  const tld = tldOf(domain);
  const base = await rdapBase(tld);
  if (base) {
    const r = await rdapCheck(base, domain, signal);
    if (r !== "unknown") return { status: r, source: "rdap" };
  }
  if (signal?.aborted) return { status: "unknown", source: "rdap" };
  return { status: await whoisCheck(tld, domain), source: "whois" };
}

function authoritativeDeduped(domain: string, signal?: AbortSignal): Promise<Verdict> {
  let p = inflight.get(domain);
  if (!p) {
    p = authoritative(domain, signal).finally(() => inflight.delete(domain));
    inflight.set(domain, p);
  }
  return p;
}

async function checkOne(domain: string, emit: Emit, signal: AbortSignal | undefined) {
  const dns = await dnsCheck(domain);
  if (signal?.aborted) return;
  if (dns === "registered") {
    const r: DomainResult = { domain, status: "taken", verified: true, source: "dns" };
    put(r);
    return emit(r);
  }

  const v = await authoritativeDeduped(domain, signal);
  if (signal?.aborted) return;
  if (v.status !== "unknown") {
    const r: DomainResult = { domain, status: v.status, verified: true, source: v.source };
    put(r);
    return emit(r);
  }
  emit({ domain, status: "unknown", verified: false, source: v.source, noDns: dns === "nxdomain" });
}

export async function checkMany(domains: string[], emit: Emit, signal?: AbortSignal): Promise<void> {
  const cached = await getMany(domains);
  const work: Promise<void>[] = [];
  for (const domain of domains) {
    const c = cached.get(domain);
    if (c?.verified) {
      emit({ domain, ...c, source: "cache" });
      continue;
    }
    work.push(checkOne(domain, emit, signal).catch(() => {}));
  }
  await Promise.all(work);
}
