#!/bin/sh
# Runs ON THE SERVER, in the clone of the repo (the GitHub Action calls it over SSH).
# Optional settings go in .env.deploy next to this repo's docker-compose.yml (not committed):
#   SUPABASE_DB_CONTAINER=supabase-db                                           # apply new migrations via this container
#   SUPABASE_BASELINE=20261227090000   # one-time, see below in the script (remove after the first run)
#   (alternative: SUPABASE_DB_URL=... plus PGPASSWORD='...' to use the Supabase CLI)
#   SUPABASE_FUNCTIONS_DIR=/path/to/supabase/docker/volumes/functions           # self-hosted Edge Functions
#   SUPABASE_DOCKER_DIR=/path/to/supabase/docker                                # to restart the functions service
set -eu
cd "$(dirname "$0")/.."

# Export everything in .env.deploy (so PGPASSWORD reaches the CLI); tolerate Windows line endings.
if [ -f .env.deploy ]; then
  set -a
  eval "$(tr -d '\r' < .env.deploy)"
  set +a
fi

git fetch origin main
git reset --hard origin/main

if [ -n "${SUPABASE_DB_CONTAINER:-}" ]; then
  # Apply new migrations through the Supabase database container (its own PGPASSWORD is used).
  echo "==> Applying database migrations (container $SUPABASE_DB_CONTAINER)"
  dbsql() { docker exec -i "$SUPABASE_DB_CONTAINER" psql -U postgres -d postgres -v ON_ERROR_STOP=1 -qtAX "$@"; }
  if [ -n "${SUPABASE_BASELINE:-}" ]; then
    # One-time: the database was set up by hand, so record every migration up to this version
    # (inclusive) as already applied. Remove SUPABASE_BASELINE from .env.deploy afterwards.
    echo "    baseline: marking migrations up to $SUPABASE_BASELINE as applied"
    dbsql -c "create schema if not exists supabase_migrations; create table if not exists supabase_migrations.schema_migrations (version text not null primary key, statements text[], name text);"
    for f in supabase/migrations/*.sql; do
      base=$(basename "$f" .sql)
      version=${base%%_*}
      if [ "$version" -le "$SUPABASE_BASELINE" ]; then
        dbsql -c "insert into supabase_migrations.schema_migrations (version, name) values ('$version', '${base#*_}') on conflict do nothing"
      fi
    done
  fi
  applied=$(dbsql -c "select version from supabase_migrations.schema_migrations") || {
    echo "Cannot read supabase_migrations.schema_migrations; refusing to guess which migrations ran." >&2
    exit 1
  }
  for f in supabase/migrations/*.sql; do
    base=$(basename "$f" .sql)
    version=${base%%_*}
    name=${base#*_}
    if printf '%s\n' "$applied" | grep -qx "$version"; then continue; fi
    echo "    applying $base"
    tr -d '\r' < "$f" | dbsql -1 -f -
    dbsql -c "insert into supabase_migrations.schema_migrations (version, name) values ('$version', '$name')"
  done
elif [ -n "${SUPABASE_DB_URL:-}" ]; then
  echo "==> Applying database migrations"
  export SUPABASE_DB_PASSWORD="${SUPABASE_DB_PASSWORD:-${PGPASSWORD:-}}"
  npx --yes supabase@latest db push --db-url "$SUPABASE_DB_URL" --yes
fi

if [ -n "${SUPABASE_FUNCTIONS_DIR:-}" ]; then
  echo "==> Updating Edge Functions"
  for f in supabase/functions/*/; do
    mkdir -p "$SUPABASE_FUNCTIONS_DIR/$(basename "$f")"
    cp -r "$f". "$SUPABASE_FUNCTIONS_DIR/$(basename "$f")/"
  done
  if [ -n "${SUPABASE_DOCKER_DIR:-}" ]; then
    (cd "$SUPABASE_DOCKER_DIR" && docker compose restart functions)
  fi
fi

echo "==> Rebuilding web app"
docker compose up -d --build
docker image prune -f
echo "==> Deployed $(git rev-parse --short HEAD)"
