#!/bin/sh
set -e
if [ "${SKIP_MIGRATIONS:-0}" != "1" ]; then
  node /app/migrator/scripts/migrate.mjs
fi
exec node /app/server.js
