import { tldOf } from "@/lib/domain";
import { engine } from "./lookup";
import { redis } from "./redis";

/** What the detail sheet shows for a domain. Every field is optional: registries differ a lot. */
export interface DomainDetails {
  domain: string;
  registered: boolean;
  registrar?: string;
  registrarUrl?: string;
  created?: string;
  updated?: string;
  expires?: string;
  status?: string[];
  nameservers?: string[];
  rdapUrl?: string;
}

const TTL_SEC = 3600;

interface RdapEntity {
  roles?: string[];
  vcardArray?: [string, [string, unknown, string, unknown][]];
  links?: { href?: string; rel?: string }[];
}

interface RdapDomain {
  events?: { eventAction?: string; eventDate?: string }[];
  status?: string[];
  nameservers?: { ldhName?: string }[];
  entities?: RdapEntity[];
}

function registrarOf(entities: RdapEntity[] = []) {
  const reg = entities.find((e) => e.roles?.includes("registrar"));
  if (!reg) return {};

  const fn = reg.vcardArray?.[1]?.find((p) => p[0] === "fn")?.[3];
  const url = reg.links?.find((l) => l.href?.startsWith("http") && l.rel !== "self")?.href;

  return { registrar: typeof fn === "string" ? fn : undefined, registrarUrl: url };
}

function eventDate(data: RdapDomain, action: string) {
  return data.events?.find((e) => e.eventAction === action)?.eventDate;
}

/** RDAP lookup for the detail sheet. Cached for an hour. Returns null when the registry has no RDAP or didn't answer. */
export async function getDomainDetails(domain: string): Promise<DomainDetails | null> {
  const key = `details:v1:${domain}`;
  const hit = await redis?.get(key).catch(() => null);
  if (hit) return JSON.parse(hit) as DomainDetails;

  const base = await engine.rdapBase(tldOf(domain));
  if (!base) return null;

  const url = `${base.replace(/\/$/, "")}/domain/${domain}`;
  const res = await fetch(url, {
    headers: { accept: "application/rdap+json", "user-agent": "my.tld (+https://mytld.dev)" },
    signal: AbortSignal.timeout(5000),
  }).catch(() => null);

  if (!res) return null;

  let details: DomainDetails;

  if (res.status === 404) {
    details = { domain, registered: false, rdapUrl: url };
  } else if (res.ok) {
    const data = (await res.json()) as RdapDomain;
    details = {
      domain,
      registered: true,
      ...registrarOf(data.entities),
      created: eventDate(data, "registration"),
      updated: eventDate(data, "last changed"),
      expires: eventDate(data, "expiration"),
      status: data.status,
      nameservers: data.nameservers?.map((n) => n.ldhName?.toLowerCase()).filter((n): n is string => Boolean(n)),
      rdapUrl: url,
    };
  } else {
    return null; // 429 / 5xx: don't cache
  }

  await redis?.set(key, JSON.stringify(details), "EX", TTL_SEC).catch(() => {});
  return details;
}
