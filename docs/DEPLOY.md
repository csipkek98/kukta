# Deploying Kukta on a home server

The web app runs as one small Docker container (nginx serving the static Expo web build).
It also needs a Supabase backend. This guide covers both.

```
Browser ──HTTPS──> reverse proxy ──> kukta-web container (static files)
   │
   └──HTTPS──> Supabase API (database, auth)
```

The browser talks to Supabase directly, so the Supabase URL must be reachable from your
users' devices, not only from inside Docker.

## 1. Supabase backend

Pick one:

- **Supabase Cloud (simplest).** Create a free project at supabase.com. You get an HTTPS API URL
  and keys, with backups handled for you.
- **Self-hosted on the same server.** Follow Supabase's self-hosting guide (Docker Compose:
  https://supabase.com/docs/guides/self-hosting/docker). Expose its API gateway (Kong, port
  8000 by default) through your reverse proxy with HTTPS, e.g. `https://supabase.example.com`.
  Change all default secrets in its `.env` before first start.

### Apply the database schema

All schema, security rules, functions and reference data (course types, units, Hungarian texts)
are in `supabase/migrations/`. Apply them from this repository:

```bash
# Supabase Cloud: link once, then push
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push

# Self-hosted: push straight to the database
npx supabase db push --db-url "postgresql://postgres:<password>@<server>:5432/postgres"
```

Run `db push` again after pulling new versions of Kukta; it only applies new migrations.

### Auth settings

In the Supabase dashboard (Cloud: Authentication → URL Configuration; self-hosted: the
`SITE_URL` / `ADDITIONAL_REDIRECT_URLS` / `ENABLE_EMAIL_AUTOCONFIRM` settings in its `.env`):

- **Site URL:** the address of the Kukta web app, e.g. `https://kukta.example.com`.
- **Email confirmation:** on by default. It needs working email (SMTP). Without SMTP, either
  set up SMTP or turn confirmation off (only if your instance is private).
- **Sign-ups:** if only your household should use it, disable new sign-ups after creating the
  accounts.

## 2. Kukta web container

On the server, in a clone of this repository:

```bash
cp .env.docker.example .env.docker
# edit .env.docker: SUPABASE_URL and SUPABASE_KEY (the publishable / anon key, never the secret one)
docker compose up -d --build
```

The app listens on port 8080. Put your reverse proxy (Caddy, Traefik, Nginx Proxy Manager…)
in front of it for HTTPS, e.g. with Caddy:

```
kukta.example.com {
    reverse_proxy localhost:8080
}
```

The Supabase settings are read when the container starts (written to `/config.js`), so the
same image works for any backend: change `.env.docker` and run `docker compose up -d`.
The container refuses to start if they are missing.

### Updating

```bash
git pull
npx supabase db push            # new migrations, if any
docker compose up -d --build    # rebuild and restart the web app
```

### Without Docker Compose

```bash
docker build -t kukta-web .
docker run -d --name kukta-web --restart unless-stopped -p 8080:80 \
  -e SUPABASE_URL=https://supabase.example.com \
  -e SUPABASE_KEY=sb_publishable_xxx \
  kukta-web
```

## 3. Mobile apps

Not released yet. The plan (store builds with EAS, app identifiers) is decided once the app
is feature-complete. The native apps will use the same Supabase backend.
