import { z } from "zod";
import { ALL_TLDS } from "@/lib/tlds";
import { tldOf } from "@/lib/domain";
import { isValidDomain } from "@/lib/domain";
import { checkMany } from "@/lib/lookup";
import { clientIp } from "@/lib/client-ip";
import { rateLimit } from "@/lib/ratelimit";
import { metricsRecorder } from "@/lib/engine-metrics";
import { trackUsage } from "@/lib/stats";

const SUPPORTED = new Set<string>(ALL_TLDS);

/** Domains per minute and IP. Each one can cost a registry request, so requests alone are not a limit. */
const DOMAIN_LIMIT = Number(process.env.CHECK_DOMAIN_LIMIT ?? 1500);

const Body = z.object({ domains: z.array(z.string().max(253)).min(1).max(800) });

/**
 * POST { domains: string[] } → text/event-stream
 *   data: {"domain":"hello.com","status":"taken","verified":true,"source":"dns"}
 *   …
 *   event: done
 *
 * SSE framing is consumed via fetch() + ReadableStream on the client (allows POST + abort).
 * text/event-stream is excluded from compression by Traefik (Coolify) and Next, so events
 * are flushed as they're produced instead of being buffered.
 */
export async function POST(req: Request) {
  const ip = clientIp(req.headers);
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return Response.json({ error: "unsupported_media_type" }, { status: 415 });
  if (Number(req.headers.get("content-length") ?? 0) > 32_768) return Response.json({ error: "too_large" }, { status: 413 });
  if (!(await rateLimit(`check:${ip}`, Number(process.env.CHECK_RATE_LIMIT ?? 60), 60))) {
    return Response.json({ error: "rate_limited" }, { status: 429 });
  }

  const raw = await readLimited(req, 32_768);
  if (raw === null) return Response.json({ error: "too_large" }, { status: 413 });
  let json: unknown = null;
  try {
    json = JSON.parse(raw);
  } catch {}
  const parsed = Body.safeParse(json);
  if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });
  const domains = [...new Set(parsed.data.domains.map((d) => d.toLowerCase()))].filter((d) => isValidDomain(d) && SUPPORTED.has(tldOf(d)));
  if (domains.length && !(await rateLimit(`check-domains:${ip}`, DOMAIN_LIMIT, 60, domains.length))) {
    return Response.json({ error: "rate_limited" }, { status: 429 });
  }
  trackUsage(domains.length);

  const enc = new TextEncoder();
  const abort = new AbortController();
  req.signal.addEventListener("abort", () => abort.abort());

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const write = (s: string) => {
        if (!abort.signal.aborted) controller.enqueue(enc.encode(s));
      };
      write(": ok\n\n"); // open the stream right away
      try {
        const metrics = metricsRecorder();
        try {
          await checkMany(
            domains,
            (r) => {
              metrics.record(r);
              write(`data: ${JSON.stringify(r)}\n\n`);
            },
            { signal: abort.signal },
          );
        } finally {
          metrics.flush();
        }
        write("event: done\ndata: {}\n\n");
      } finally {
        try {
          controller.close();
        } catch {}
      }
    },
    cancel() {
      abort.abort();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
      Connection: "keep-alive",
    },
  });
}

/** Reads the body but stops at `max` bytes, so a chunked upload without Content-Length can't fill memory. */
async function readLimited(req: Request, max: number): Promise<string | null> {
  if (!req.body) return "";
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > max) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return "";
  }
  return Buffer.concat(chunks).toString("utf8");
}
