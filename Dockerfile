# syntax=docker/dockerfile:1.7
# my.tld — production image for Coolify (Dockerfile build pack).
#
# Coolify settings:
#   Build pack: Dockerfile · Port: 3000 · Healthcheck: handled by the image (/api/health)
#   Env: DATABASE_URL, REDIS_URL, AUTH_SECRET, AUTH_URL=https://mytld.dev,
#        AUTH_RESEND_KEY, AUTH_GITHUB_ID/SECRET, AUTH_GOOGLE_ID/SECRET, ADMIN_EMAILS
# Migrations run automatically on container start (set SKIP_MIGRATIONS=1 to disable).

ARG NODE_VERSION=24-alpine

# ── deps: full install (cached until the lockfile changes) ──
FROM node:${NODE_VERSION} AS deps
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

# ── build: Next.js standalone output ──
FROM node:${NODE_VERSION} AS build
RUN corepack enable
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm build

# ── migrator: tiny, flat node_modules with just what migrate.mjs needs ──
FROM node:${NODE_VERSION} AS migrator
WORKDIR /migrator
COPY package.json ./package.ref.json
RUN DRIZZLE=$(node -p "require('./package.ref.json').dependencies['drizzle-orm']") \
 && PG=$(node -p "require('./package.ref.json').dependencies['postgres']") \
 && echo '{"type":"module","private":true}' > package.json \
 && npm install --omit=dev --no-audit --no-fund "drizzle-orm@$DRIZZLE" "postgres@$PG" \
 && rm package.ref.json
COPY scripts/migrate.mjs ./scripts/migrate.mjs
COPY drizzle ./drizzle

# ── runtime ──
FROM node:${NODE_VERSION} AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    UV_THREADPOOL_SIZE=16

RUN addgroup -S app && adduser -S app -G app

COPY --from=build    --chown=app:app /app/.next/standalone ./
COPY --from=build    --chown=app:app /app/.next/static ./.next/static
COPY --from=build    --chown=app:app /app/public ./public
COPY --from=migrator --chown=app:app /migrator ./migrator
COPY --chown=app:app scripts/docker-entrypoint.sh ./docker-entrypoint.sh

USER app
EXPOSE 3000

HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/api/health" >/dev/null || exit 1

ENTRYPOINT ["./docker-entrypoint.sh"]
