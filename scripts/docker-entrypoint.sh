#!/bin/sh
set -e

# Bind on all interfaces, IPv4 *and* IPv6. Docker/Coolify may override HOSTNAME with the
# container id at runtime, and Coolify's health check calls "localhost", which resolves
# to ::1 first on Alpine — an IPv4-only bind (0.0.0.0) would make it fail.
export HOSTNAME="${BIND_HOST:-::}"
export PORT="${PORT:-3000}"

if [ "${SKIP_MIGRATIONS:-0}" != "1" ]; then
  node /app/migrator/scripts/migrate.mjs
fi

echo "[start] listening on [${HOSTNAME}]:${PORT}"
exec node /app/server.js
