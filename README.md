# Kukta

Kukta is a recipe and cookbook manager for web, iOS and Android. It is built with Expo (React Native + Expo Router + TypeScript) and Supabase (Postgres, Auth, Row Level Security, Edge Functions). The UI is in Hungarian.

The plan and data model are in [docs/PLAN.md](docs/PLAN.md).

## Features

- **Recipes**: structured ingredients (quantity, unit, name, note), photos, course types, side dishes, filters and search. Quantities scale by the number of servings on the recipe page.
- **Import**: create a recipe from a web page (Edge Function `import-recipe`). Imported recipes are marked and can be filtered.
- **Cookbooks**: every user has a personal cookbook, and can create shared ones. Members have a role (owner, editor, viewer) and are invited by e-mail.
- **Inspiration**: a random recipe, and a menu generator that can filter by course types and side dishes.
- **Shopping cart**: add the ingredients of recipes to a cart.
- **Accounts**: invite-only registration, password reset by e-mail, admin accounts, read-only accounts (for test and demo users) and accounts that cannot invite.
- **Appearance**: color themes with light/dark mode, saved per account.

## Requirements

- Node.js 24 (the version CI uses; 20+ should also work)
- Docker Desktop, for the local Supabase stack

## First run

```bash
npm install
cp supabase/.env.example supabase/.env   # config.jsonc reads it (git-ignored)
npm run db:start          # starts local Supabase and applies migrations + seed
cp .env.example .env.local
```

Put `PUBLISHABLE_KEY` from `npx supabase status` into `EXPO_PUBLIC_SUPABASE_KEY`. Then start the app:

```bash
npm run web               # or: npm start, then press a / i for a device
```

Registration is invite-only. Create your first local account in Studio (http://127.0.0.1:54323 →
Authentication → Users → Add user, with auto-confirm); it can then invite others from Settings.
The invitation e-mails land in Mailpit. Every new user gets a personal cookbook, "Saját receptek", which is also set as their default.

On a phone or emulator, `127.0.0.1` is not your computer: see the notes in `.env.example` for the right URL.

## Useful commands

| Command | What it does |
|---|---|
| `npm start` / `npm run web` / `npm run android` / `npm run ios` | Start the Expo dev server |
| `npm run db:start` / `npm run db:stop` | Start / stop the local Supabase stack |
| `npm run db:reset` | Rebuild the local database from migrations and seed (deletes local data) |
| `npm run db:types` | Regenerate `src/lib/database.types.ts` after a schema change |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm test` | Unit tests (Vitest) |
| `npm run db:smoke` | Database smoke test (RLS + RPCs). It rolls back, so no data is left behind |
| `npm run db:sample -- dev@kukta.test` | Add 30 sample recipes to that user's default cookbook (create the user first) |

Supabase Studio runs at http://127.0.0.1:54323 and Mailpit (local email) at http://127.0.0.1:54324.

To send real e-mail from the local stack, put your SMTP account in `supabase/.env.local`
(git-ignored), using the variable names from `supabase/.env.example`, set `SMTP_ENABLED=true`, and restart
with `npm run db:stop` and `npm run db:start`. Links in those e-mails point at this computer.

Dev helpers for special accounts are in `supabase/dev/` (`make-admin.sql`, `make-read-only.sql`).

## Continuous integration

[`ci.yml`](.github/workflows/ci.yml) runs on every push to `main` and on pull requests:

- typecheck, lint, unit tests and a web export;
- all migrations plus the database smoke test against a throwaway Supabase stack.

Deploys to the home server run automatically after CI passes on `main`. The manual
[`android-apk.yml`](.github/workflows/android-apk.yml) workflow builds an Android APK on EAS
with the version currently in `package.json`. The version in the repo is `x.y.z-SNAPSHOT` (the
suffix is stripped for a build); each successful deploy bumps it to `x.y.(z+1)-SNAPSHOT`, so an
APK's version shows which deploy it was built from.

## Deploying

The web app ships as a Docker image (`Dockerfile`, `docker-compose.yml`). See
[docs/DEPLOY.md](docs/DEPLOY.md) for the full setup on a home server, including the
Supabase backend, the mobile builds and the automatic deploys. Never commit real keys or
passwords: server configuration lives in git-ignored `.env*` files (see `.env.docker.example`).

## Layout

```
src/app/           Expo Router screens (login, set-password, (tabs)/recipes|inspiration|cart|settings)
src/components/    shared UI (app-tabs.tsx native, app-tabs.web.tsx web)
src/hooks/         data hooks (TanStack Query)
src/i18n/          t() backed by the univ table; hu.ts = hardcoded Hungarian labels
src/lib/           Supabase client, auth context, theme, scaling, units, generated DB types
supabase/          config, migrations, seed, Edge Functions, e-mail templates, SQL tests
tests/             Vitest unit tests
docker/            nginx config and container entrypoint
scripts/           deploy and helper scripts
docs/              plan, deploy guide
```

## License

See [LICENSE](LICENSE).
