# my.tld

Instant domain availability across 640 TLDs. Next.js 16 (App Router) · Postgres + Drizzle · Redis · Auth.js v5.

## Dev

```bash
pnpm install
pnpm services:up        # Postgres + Redis via docker compose
cp .env.example .env.local   # then: npx auth secret
pnpm db:migrate
pnpm dev
```

## Lookup pipeline (`@mytld/engine`)

The search engine is the open-source package [`@mytld/engine`](https://www.npmjs.com/package/@mytld/engine) ([GitHub](https://github.com/my-tld/mytld-engine)). `src/lib/lookup.ts` configures it.

Per domain, all concurrently, streamed to the client as SSE frames over `POST /api/check`:

1. **Cache:** in-process L1 → one Redis `MGET` for the whole batch.
2. **DNS NS query** via `dns.promises.Resolver` (c-ares). Unlike `dns.lookup`, this skips libuv's 4-thread pool, so hundreds of queries run in parallel on the event loop.
   - NS present → **taken** (final).
   - NXDOMAIN → **not** treated as free (registered names can be undelegated: on hold, parked, reserved). Goes to step 3.
   - Timeout/SERVFAIL → retried on a different resolver.
3. **Authoritative check** for NXDOMAIN or unclear names: RDAP via the IANA bootstrap plus overrides (`.de`, `.ch`, `.li`), then WHOIS on port 43 as a fallback. WHOIS servers are found through `whois.iana.org`.
   - Limits per registry host: a concurrency cap, request pacing (`RDAP_RPS`), and an HTTP 429 `Retry-After` cooldown shared through Redis.
   - WHOIS only reports *taken* on positive evidence. A reply it cannot parse comes back as *unknown*, never as a false *taken*.

Client side (`src/components/use-domain-stream.ts`): events are buffered and committed at most once per frame. The list uses `@tanstack/react-virtual` window virtualization, so about 20 rows are in the DOM, whether there are 25 results or 640.

## Favorites

- Domains (`hello.com`) and TLDs (`.com`) are pinned to the top of the results.
- Guests: stored in `localStorage` (`useSyncExternalStore`, synced across tabs).
- Signed in: stored in Postgres through server actions, with optimistic updates. On the first load after sign-in, guest favorites are merged into the account (`syncFavorites`) and the local copy is cleared.

## Deploy (Coolify / Hetzner)

- Build from the `Dockerfile` (`output: "standalone"`). Add Postgres and Redis as Coolify resources and set `DATABASE_URL` and `REDIS_URL`.
- Run migrations as a pre-deploy command: `pnpm db:migrate`, or build the `migrate` stage.
- Set `AUTH_URL=https://mytld.dev`. OAuth callbacks go to `https://mytld.dev/api/auth/callback/{github,google}`.
- Recommended: run a local caching resolver (Unbound) next to the app and point `DNS_SERVERS` at it. This avoids public-resolver burst limits.
- Identity Digital's RDAP (~270 TLDs) blocks bursts with a `Retry-After` of about 24 h. The engine respects it; those TLDs then fall back to WHOIS or end up *unverified* (never *available* without a registry answer).
