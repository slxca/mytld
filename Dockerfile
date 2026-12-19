# syntax=docker/dockerfile:1.7

# -----------------------------------------------------------------------------
# Base build stage (Alpine + pnpm pinned to package.json)
# -----------------------------------------------------------------------------
FROM node:22-alpine AS build-base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app

RUN apk add --no-cache libc6-compat \
  && npm install -g --no-audit --no-fund pnpm@12.18.0

# -----------------------------------------------------------------------------
# 1. Install dependencies (cached via BuildKit pnpm store mount)
# -----------------------------------------------------------------------------
FROM build-base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
  pnpm install --frozen-lockfile

# -----------------------------------------------------------------------------
# 2. Build Next.js standalone bundle
# -----------------------------------------------------------------------------
FROM build-base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Analytics is optional; the ID is baked in at build time (pages are prerendered).
ARG NEXT_PUBLIC_ANALYTICS_ID
ARG NEXT_PUBLIC_ANALYTICS_URL
ENV NEXT_PUBLIC_ANALYTICS_ID=$NEXT_PUBLIC_ANALYTICS_ID
ENV NEXT_PUBLIC_ANALYTICS_URL=$NEXT_PUBLIC_ANALYTICS_URL
ENV NODE_ENV=production
RUN pnpm build

# -----------------------------------------------------------------------------
# 3. Minimal, hardened non-root runtime image
# -----------------------------------------------------------------------------
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

# Create unprivileged user & remove package managers not needed at runtime
RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs \
  && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx /opt/yarn* /usr/local/bin/yarn /usr/local/bin/yarnpkg

# Copy only the minimal standalone server, static chunks, and public assets
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

# Zero-dependency Node healthcheck for Coolify zero-downtime rolling deploys
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server.js"]
