#!/bin/sh
# Runs ON THE SERVER, in the clone of the repo (the GitHub Action calls it over SSH).
# Optional settings go in .env.deploy next to this repo's docker-compose.yml (not committed):
#   SUPABASE_DB_URL=postgresql://postgres.<tenant>@localhost:5432/postgres     # apply new migrations
#   PGPASSWORD=<raw password, no URL-encoding needed>                           # used with the URL above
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

if [ -n "${SUPABASE_DB_URL:-}" ]; then
  echo "==> Applying database migrations"
  echo "    URL: $SUPABASE_DB_URL"
  echo "    PGPASSWORD length: ${#PGPASSWORD} (compare with POSTGRES_PASSWORD in the Supabase .env)"
  # The Supabase CLI reads its own variable; PGPASSWORD is kept for plain libpq tools.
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
