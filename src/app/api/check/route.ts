import { clientIp } from "@/server/client-ip";
import { rateLimit } from "@/server/ratelimit";
import { checkEventStream, EVENT_STREAM_HEADERS } from "@/server/check/event-stream";
import { DOMAIN_LIMIT, MAX_BODY_BYTES, REQUEST_LIMIT, WINDOW_SECONDS } from "@/server/check/limits";
import { parseDomains } from "@/server/check/parse-domains";
import { readLimited } from "@/server/check/read-body";

const fail = (error: string, status: number) => Response.json({ error }, { status });

/** POST { domains: string[] } → text/event-stream, one event per checked domain. */
export async function POST(req: Request) {
  const ip = clientIp(req.headers);

  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return fail("unsupported_media_type", 415);
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return fail("too_large", 413);
  if (!(await rateLimit(`check:${ip}`, REQUEST_LIMIT, WINDOW_SECONDS))) return fail("rate_limited", 429);

  const raw = await readLimited(req, MAX_BODY_BYTES);
  if (raw === null) return fail("too_large", 413);

  const domains = parseDomains(raw);
  if (domains === null) return fail("bad_request", 400);
  if (domains.length && !(await rateLimit(`check-domains:${ip}`, DOMAIN_LIMIT, WINDOW_SECONDS, domains.length))) return fail("rate_limited", 429);

  return new Response(checkEventStream(domains, req.signal), { headers: EVENT_STREAM_HEADERS });
}
