# Kukta web app: static Expo web build served by nginx.
# Supabase settings are given at run time (SUPABASE_URL, SUPABASE_KEY), not build time.
#
#   docker build -t kukta-web .
#   docker run -p 8080:80 -e SUPABASE_URL=https://... -e SUPABASE_KEY=sb_publishable_... kukta-web

FROM node:24-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
# --ignore-scripts: skips the Supabase CLI binary download (a dev tool, not needed to build).
RUN npm ci --ignore-scripts

COPY . .
RUN npx expo export --platform web --output-dir dist \
  # Load /config.js (written at container start) before the app bundle, and mark the page Hungarian.
  && sed -i -e 's|<head>|<head><script src="/config.js"></script>|' -e 's|<html lang="en">|<html lang="hu">|' dist/index.html \
  && grep -q 'src="/config.js"' dist/index.html

FROM nginx:1.29-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --chmod=755 docker/40-kukta-config.sh /docker-entrypoint.d/40-kukta-config.sh
COPY --from=build /app/dist /usr/share/nginx/html
# E-mail templates, fetched by the Auth container (GOTRUE_MAILER_TEMPLATES_*) so it needs no GitHub access.
COPY supabase/templates/ /usr/share/nginx/html/email-templates/
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
