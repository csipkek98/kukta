#!/bin/sh
# Runs at container start (nginx image entrypoint): writes the browser config
# from environment variables. Fails fast when they are missing.
set -eu

: "${SUPABASE_URL:?Set SUPABASE_URL to your Supabase API URL, e.g. https://supabase.example.com}"
: "${SUPABASE_KEY:?Set SUPABASE_KEY to your Supabase publishable (anon) key}"

json_escape() {
  printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g'
}

cat > /usr/share/nginx/html/config.js <<EOF
window.__KUKTA_CONFIG__ = {
  "supabaseUrl": "$(json_escape "$SUPABASE_URL")",
  "supabaseKey": "$(json_escape "$SUPABASE_KEY")"
};
EOF

echo "kukta: config.js written for $SUPABASE_URL"
