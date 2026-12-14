# Kukta

Kukta is a recipe and cookbook manager for web, iOS and Android. It is built with Expo (React Native + Expo Router) and Supabase.

The plan and data model are in [docs/PLAN.md](docs/PLAN.md).

## Requirements

- Node.js 20+
- Docker Desktop, for the local Supabase stack

## First run

```bash
npm install
npm run db:start          # starts local Supabase and applies migrations + seed
cp .env.example .env.local
```

Put `PUBLISHABLE_KEY` from `npx supabase status` into `EXPO_PUBLIC_SUPABASE_KEY`. Then start the app:

```bash
npm run web               # or: npm start, then press a / i for a device
```

Registration is invite-only. Create your first local account in Studio (http://127.0.0.1:54323 →
Authentication → Users → Add user, with auto-confirm); it can then invite others from Settings.
The invitation e-mails land in Mailpit. Every new user gets a first cookbook, "Saját receptek", which is also set as their default.

## Useful commands

| Command | What it does |
|---|---|
| `npm run db:reset` | Rebuild the local database from migrations and seed (deletes local data) |
| `npm run db:types` | Regenerate `src/lib/database.types.ts` after a schema change |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm run db:smoke` | Database smoke test (RLS + RPCs). It rolls back, so no data is left behind |
| `npm run db:sample -- dev@kukta.test` | Add 30 sample recipes to that user's default cookbook (create the user first) |

Supabase Studio runs at http://127.0.0.1:54323 and Mailpit (local email) at http://127.0.0.1:54324.

To send real e-mail from the local stack, put your SMTP account in `supabase/.env.local`
(git-ignored), using the variable names from `supabase/.env`, set `SMTP_ENABLED=true`, and restart
with `npm run db:stop` and `npm run db:start`. Links in those e-mails point at this computer.

## Deploying

The web app ships as a Docker image (`Dockerfile`, `docker-compose.yml`). See
[docs/DEPLOY.md](docs/DEPLOY.md) for the full setup on a home server, including the
Supabase backend.

## Layout

```
src/app/           Expo Router screens (login, (tabs)/recipes|inspiration|cart|settings)
src/components/    shared UI (app-tabs.tsx native, app-tabs.web.tsx web)
src/hooks/         data hooks (TanStack Query)
src/i18n/          t() backed by the univ table; hu.ts = hardcoded Hungarian labels
src/lib/           Supabase client, auth context, theme, generated DB types
supabase/          config, migrations, seed, SQL tests
```
