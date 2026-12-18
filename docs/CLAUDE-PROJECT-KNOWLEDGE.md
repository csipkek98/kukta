# Kukta – knowledge for a Claude Project

Paste the "Custom instructions" section into the Project's instructions field. Upload this file (and, if you like, `docs/PLAN.md`, `docs/DEPLOY.md`, `AGENTS.md`) as Project knowledge.
Do NOT upload `.env.local`, `.env.docker`, `supabase/.env`, `supabase/.env.local` or anything with keys.

---

## 1. Custom instructions (short, for the Project's instruction field)

You are helping with **Kukta**, a recipe and cookbook manager (web + iOS + Android) built with Expo (React Native, Expo Router, TypeScript) and Supabase. The UI is Hungarian (`hu`). The owner is a solo developer who self-hosts the web app on a Windows home server.

Rules:
- Expo SDK 58 / React Native 0.88 / React 19 / TypeScript 6. Expo breaks APIs every SDK: check the versioned docs (`https://docs.expo.dev/versions/v58.0.0/`, `https://docs.expo.dev/llms.txt`) before writing Expo/EAS/RN code; do not rely on memory.
- Add packages with `npx expo install <pkg>`, never `npm add`. Prefer Expo modules over third-party libraries.
- Routes live in `src/app/` (Expo Router). Keep components, hooks and utils outside it. There are no `ios/` or `android/` folders (Continuous Native Generation): never create or edit native folders, use `app.json` and config plugins.
- Before calling a task done run `npm run typecheck` and `npm run lint`.
- All UI text goes through `t(key)` (table `univ`, language `hu`). Hardcoded labels live in `src/i18n/hu.ts`. New `univ` rows and reference data go in a **new migration** (`insert … on conflict do update`), never only in `seed.sql`.
- Schema changes: new file in `supabase/migrations/`, then `npm run db:types` to regenerate `src/lib/database.types.ts`, and extend `supabase/tests/smoke.sql` when RLS/RPC change.
- Authorization is enforced in the database (RLS + RPCs); the app only hides buttons. Never rely on client checks.
- Don't commit or push unless asked. Answer in the user's language (they write English, the product is Hungarian).

---

## 2. Product and decisions

Decided 2026-12-14:
- Fresh start, no legacy data.
- Stack: Expo + Supabase (Postgres, Auth, RLS, RPC, Storage, Edge Functions). NestJS / ASP.NET alternatives were declined.
- Cookbooks are shared between users; each member has a role `owner | editor | viewer`.
- `side_dishes` is a text[] on each recipe naming what it is served with (e.g. `rizs`). The user said "keep it that way": do **not** turn it into a course type or recipe links. The random-recipe filter keeps recipes whose list contains the chosen value. Values are normalized (trimmed, lowercased, de-duplicated).
- Ingredients are structured: quantity (nullable = "ízlés szerint") + unit + name + optional note. Hungarian number formatting (`0,5`, `1½`).
- Registration is invite-only (public sign-up off in Auth). Invites go through the `invite-user` Edge Function; the new account lands on `/set-password`.
- Web is self-hosted in Docker (not Vercel/Netlify/EAS Hosting). No app-store uploads yet; bundle ID/EAS setup was deferred until the app is feature-complete (an Android preview APK build exists, see below).

Project status (as of 2026-12-17): phases 1–5 done (foundation, recipe list/view, create/edit/delete, cookbooks & settings, inspiration). Phase 6 (release): web ready and auto-deployed; mobile store builds postponed; iOS not released.

Features added after the original plan (PLAN.md is partly outdated on these):
- **Recipe photo** (one per recipe, private Storage bucket, object name `<cookbook_id>/<uuid>.jpg`, `expo-image-picker` + `expo-image-manipulator`).
- **Shopping cart** (`cart_recipes`, `cart_items`, per user; name/ingredients are copied so later recipe edits or deletion don't disturb ticks). Tab `/cart`; new users land on the recipes tab, not the cart.
- **Custom units**: `unit_code` is free short text (≤30 chars); known codes use label `unit.<code>`, others are shown as typed.
- **Import from a web page** (`import-recipe` Edge Function, allowlist `nosalty.hu`, schema.org Recipe data, SSRF-guarded, size/time limits); recipes get `is_imported`.
- **Account flags on `profiles`**: `is_read_only`, `can_invite` (default **false** for new accounts), `is_admin`. Admins get "Users and permissions" in Settings. Read-only is enforced by restrictive RLS policies.
- Cookbook invites for existing users come as an in-app popup (`my_pending_invites()`), no e-mail; invitable users picked from a list (`invitable_users`).
- Recipe list can search **all cookbooks** at once.
- **Themes + light/dark/system** (`src/lib/theme.ts`, `appearance.tsx`), saved per account in `profiles.theme` / `profiles.color_mode`. Theme ids are validated in the app (new themes need no migration, only `univ` texts).
- Web header is centered to match the content column.

Still open: password reset, scaling quantities by servings, more languages (only `hu` seeded), tests with Vitest/Maestro (only SQL smoke test exists).

---

## 3. Tech stack (package.json)

expo ~58.1, react-native 0.88.2, react 19.3, expo-router ~58.1 (typed routes, React Compiler enabled), react-native-paper (UI kit, chosen), @tanstack/react-query (data), react-hook-form + zod 4 (forms), @supabase/supabase-js 2, AsyncStorage (cached `univ`, session), react-native-web (web build, `web.output: "single"` SPA), TypeScript ~6, ESLint 9 + eslint-config-expo, supabase CLI 3.6.

App identity: name Kukta, slug `kukta`, scheme `kukta`, Android package `net.laceserver.kukta`, Expo owner `csipkek98`, EAS projectId in `app.json`. Public site: https://kukta.laceserver.net. GitHub: `csipkek98/kukta`, branch `main`.

Scripts: `npm start|web|android|ios`, `typecheck`, `lint`, `db:start|stop|reset`, `db:types`, `db:smoke`, `db:sample -- <email>`.

---

## 4. Code layout

```
src/app/            Expo Router: _layout (providers, auth gate Stack.Protected), index, login, set-password,
                    (tabs)/recipes [index, new, [id]/index, [id]/edit], (tabs)/inspiration [index, menu, random],
                    (tabs)/cart, (tabs)/settings [index, cookbooks/[id], users/index, users/[id]]
src/components/     app-tabs.tsx (native tabs) / app-tabs.web.tsx (top bar), screen, recipe-form, ingredient-editor,
                    side-dish-input, recipe-filters, recipe-list-views (phone list vs wide table), recipe-import,
                    recipe-image, photo-input, cookbook-switcher, invite-popup, invite-*-card, appearance-card,
                    dialogs, select-dialog, chip-row, add-to-cart-button, inspiration-controls
src/hooks/          TanStack Query hooks: use-recipes, use-cookbooks, use-cookbook-admin, use-active-cookbook,
                    use-cart, use-inspiration, use-lookups, use-import-recipe, use-invite-user, use-admin-users,
                    use-recipe-images, use-stack-options, use-debounced
src/lib/            supabase.ts, auth.tsx, theme.ts, appearance.tsx, permissions.ts (canEdit = owner|editor),
                    recipe-form.ts (zod schema), format.ts, units.ts, cart.ts, recipe-image.ts, database.types.ts (generated)
src/i18n/           i18n.tsx (t(), univ loader + AsyncStorage cache; lookup: current lang → hu → key), hu.ts
supabase/           migrations/ (21 files, 2026-12-14 … 2027-01-03), functions/{import-recipe,invite-user},
                    seed.sql, tests/smoke.sql, dev/*.sql (sample-recipes, make-admin, make-read-only), templates/invite.html
docker/ Dockerfile docker-compose.yml  nginx static serving; runtime /config.js from SUPABASE_URL + SUPABASE_KEY
scripts/            deploy.sh (runs on the server), run-sql.mjs (psql inside local supabase_db_kukta container)
.github/workflows/  ci.yml (app, database, docker, deploy), android-apk.yml
```

Layout rules: phones (<768 px) get a simplified list with filters behind a "Szűrők" button; wide screens get a table with filters always visible. Course types and page sizes are chips, not dropdown menus (menus get clipped on short screens; Paper's page-size dropdown grabs focus on web). Active cookbook is chosen: last used this session → `profiles.default_cookbook_id` → first membership. New accounts get a first cookbook "Saját receptek". If a user has none, the screen asks them to create one.

---

## 5. Data model (current)

Tables: `course_types`, `units`, `univ (key, lang, text)`, `cookbooks`, `cookbook_members (role)`, `cookbook_invites`, `profiles` (display_name, default_cookbook_id, language, is_read_only, can_invite, is_admin, theme, color_mode, email), `recipes` (cookbook_id, name, description, instructions, is_fast, course_type_id, side_dishes text[], servings, image_path, is_imported, created_by, timestamps), `recipe_ingredients (position, quantity, unit_code, name, note)`, `cart_recipes`, `cart_items`. Storage bucket for recipe images.

RPCs: `create_cookbook`, `accept_invite`, `my_pending_invites`, `invitable_users`, `generate_menu`, `random_recipe` (with exclude list for "Másikat!"), `side_dish_options`, `save_recipe(recipe jsonb, ingredients jsonb)` (atomic upsert incl. image_path, is_imported), plus helper `has_cookbook_role` (security definer, avoids policy recursion).

RLS summary: reference tables readable by everyone (incl. anon, for login screen); cookbooks/members/recipes readable by members; recipes and ingredients written by owner/editor; cookbooks and members managed by owner (last owner can't leave); `profiles` users may update only display_name, default_cookbook_id, language, theme, color_mode; flags are changed only by admins/SQL; cart rows are own-only; read-only accounts blocked by restrictive policies.

---

## 6. Local development

Requirements: Node 20+ (CI uses 24), Docker Desktop.

```
npm install
npm run db:start                # local Supabase, applies migrations + seed
cp .env.example .env.local      # EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_KEY (PUBLISHABLE_KEY from `npx supabase status`)
npm run web
```
Android emulator uses `http://10.0.2.2:54321`; a physical phone uses the PC's LAN IP. Create the first local user in Studio (http://127.0.0.1:54323 → Authentication → Users, auto-confirm); invitation mails appear in Mailpit (http://127.0.0.1:54324). Local test accounts and passwords are listed in `.env.example`.

---

## 7. Deployment

- **Web**: Docker image (nginx + static Expo export). `docker compose up -d --build` with `.env.docker` (`SUPABASE_URL`, `SUPABASE_KEY` = publishable key only). Port 8080, behind a reverse proxy with HTTPS.
- **Backend**: Supabase (Cloud or self-hosted Docker). Apply migrations with `npx supabase db push`. Auth: Site URL = web address, **sign-ups must be off**, SMTP needed for invites. Deploy Edge Functions `invite-user` and `import-recipe`. Hungarian invite e-mail template: `supabase/templates/invite.html`, subject "Meghívó a Kuktába". First account is created in the dashboard (not "Send invitation").
- **Auto-deploy**: pushes to `main` run the `deploy` job in `ci.yml` on a **self-hosted runner** (label `kukta`, Windows service on FAM-SERVER running as `.\user`), after the `app`, `database` and `docker` jobs pass. It runs `scripts/deploy.sh` in the clone at repo variable `DEPLOY_PATH` (`C:/Users/USER/Desktop/Docker/kukta-server/kukta`). The server is a Windows box without sshd (SSH deploy was dropped for the runner, so no open port).
  - The deploy step **must use `shell: cmd`** and call `%ProgramFiles%\Git\bin\sh.exe` directly: plain `bash` there is the WSL launcher with no distro, and PowerShell scripts are blocked by execution policy.
  - Migrations and Edge Functions are applied only if the server has an untracked `.env.deploy` (`SUPABASE_DB_CONTAINER` or `SUPABASE_DB_URL`, `SUPABASE_FUNCTIONS_DIR`, `SUPABASE_DOCKER_DIR`, optional one-time `SUPABASE_BASELINE`); otherwise run `supabase db push` / copy functions by hand.
  - CI Docker job logs in to Docker Hub (secrets `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN`) to avoid rate limits. The database job reserves ports 54320–54329 to avoid ephemeral-port clashes.
- **Android**: APK via EAS `preview` profile (`eas.json`, internal distribution, autoIncrement); env vars set with `eas env:set` (publishable key only); also `android-apk.yml`. iOS not released.
- Run EAS as `npx eas-cli@latest <cmd>`.

---

## 8. Working agreements and gotchas

- Windows host: use PowerShell syntax for commands I give you; Git Bash exists for POSIX scripts.
- Project memory notes (from previous Claude Code sessions): stack decision (2026-12-14) and deploy setup (2026-12-16), both captured above.
- Uncommitted work at the time of writing (2026-12-17): recipe detail screen got a delete button with confirmation dialog + snackbar on failure; ingredient quantity input limited to 4 digits; servings limited to 2 digits (`src/app/(tabs)/recipes/[id]/index.tsx`, `src/components/ingredient-editor.tsx`, `src/components/recipe-form.tsx`).
- Last commits: per-account theme and mode; centered stack header on web; color themes with light/dark; new users land on recipes tab; Docker Hub login in CI.
- PLAN.md still says "UI kit: Paper or Tamagui", "recipe photos out of scope" and "password reset not built": the first two are resolved (Paper; photos built), password reset is still open.
