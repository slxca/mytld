import { checkMany } from "@/server/lookup";

/**
 * Streams the result of every domain as it arrives (Server-Sent Events):
 *
 *   data: {"domain":"hello.com","status":"taken","verified":true,"source":"dns"}
 *   …
 *   event: done
 *
 * The client reads it via fetch() + ReadableStream, which allows POST and abort.
 * Aborting the request (or cancelling the stream) stops the remaining lookups.
 */
export function checkEventStream(domains: string[], requestSignal: AbortSignal): ReadableStream<Uint8Array> {
  const enc = new TextEncoder();
  const abort = new AbortController();
  requestSignal.addEventListener("abort", () => abort.abort());

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const write = (chunk: string) => {
        if (!abort.signal.aborted) controller.enqueue(enc.encode(chunk));
      };
      write(": ok\n\n"); // open the stream right away
      try {
        await checkMany(domains, (result) => write(`data: ${JSON.stringify(result)}\n\n`), { signal: abort.signal });
        write("event: done\ndata: {}\n\n");
      } finally {
        try {
          controller.close();
        } catch {
          // already closed by an abort
        }
      }
    },
    cancel() {
      abort.abort();
    },
  });
}

/** text/event-stream is not compressed by Traefik (Coolify) or Next, so events are flushed as produced. */
export const EVENT_STREAM_HEADERS = {
  "Content-Type": "text/event-stream; charset=utf-8",
  "Cache-Control": "no-cache, no-transform",
  "X-Accel-Buffering": "no",
  Connection: "keep-alive",
} as const;
