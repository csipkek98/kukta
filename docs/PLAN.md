# Kukta – project plan

Kukta is a recipe and cookbook manager for web, iOS and Android.

Status: phases 1–5 are done (foundation, recipe list and page, create/edit/delete, cookbooks and settings, meal inspiration). Phase 6: the web release is prepared for self-hosting with Docker; mobile store builds are postponed. Decisions dated 2026-12-14.

## 1. Decisions

| Topic | Decision |
|---|---|
| Frontend | Expo (React Native) + Expo Router + TypeScript. One codebase builds iOS, Android and web (through react-native-web). |
| Backend | Supabase: Postgres, Auth, Row Level Security (RLS), RPC functions |
| Data fetching | TanStack Query |
| Forms | React Hook Form + Zod |
| UI kit | React Native Paper or Tamagui (pick in phase 1) |
| Existing data | None. Fresh start: course types, units and `univ` texts come from seed files |
| Cookbook ownership | Cookbooks can be shared between users. Each member has a role: owner, editor or viewer |
| Side dish | A list field on each recipe that names what it is served with (for example `rizs`). It can hold one value or several. The random-recipe filter keeps recipes whose list contains the chosen value |
| Ingredients | Structured: quantity + unit + name (+ optional note) |
| Language | UI texts come from the `univ` table. Hungarian (`hu`) is the default. The hardcoded Hungarian labels are collected in `src/i18n/hu.ts` |

## 2. Data model (Postgres / Supabase)

```sql
profiles (
  user_id             uuid pk references auth.users on delete cascade,
  display_name        text,
  default_cookbook_id uuid null references cookbooks on delete set null,
  language            text not null default 'hu'
)

cookbooks (
  id          uuid pk default gen_random_uuid(),
  name        text not null,
  created_by  uuid not null references auth.users,
  created_at  timestamptz default now()
)

cookbook_members (
  cookbook_id uuid references cookbooks on delete cascade,
  user_id     uuid references auth.users on delete cascade,
  role        text not null check (role in ('owner','editor','viewer')),
  primary key (cookbook_id, user_id)
)

cookbook_invites (
  id          uuid pk default gen_random_uuid(),
  cookbook_id uuid not null references cookbooks on delete cascade,
  email       citext not null,
  role        text not null check (role in ('editor','viewer')),
  invited_by  uuid not null references auth.users,
  created_at  timestamptz default now(),
  accepted_at timestamptz null,
  unique (cookbook_id, email)
)

course_types (
  id          smallint pk,
  code        text unique not null,      -- e.g. 'soup', 'main', 'dessert'
  sort_order  smallint not null          -- label = univ key 'course.<code>'
)

units (
  code        text pk,                   -- 'g','dkg','kg','ml','dl','l','ek','tk','db','csipet','gerezd',...
  sort_order  smallint not null          -- label = univ key 'unit.<code>'
)

recipes (
  id             uuid pk default gen_random_uuid(),
  cookbook_id    uuid not null references cookbooks on delete cascade,
  name           text not null check (length(trim(name)) > 0),
  description    text,
  instructions   text,
  is_fast        boolean not null default false,
  course_type_id smallint null references course_types,
  side_dishes    text[] not null default '{}',   -- e.g. {'rizs'} or {'rizs','burgonyapüré'}
  servings       smallint null,
  created_by     uuid references auth.users,
  created_at     timestamptz default now(),
  updated_at     timestamptz default now()
)

recipe_ingredients (
  id         uuid pk default gen_random_uuid(),
  recipe_id  uuid not null references recipes on delete cascade,
  position   smallint not null,
  quantity   numeric null,               -- null = "ízlés szerint" / not measured
  unit_code  text null references units,
  name       text not null,
  note       text null                   -- e.g. 'apróra vágva'
)

univ (
  key   text,
  lang  text,
  text  text not null,
  primary key (key, lang)
)
```

Indexes:
- `recipes (cookbook_id, is_fast, course_type_id)`
- `GIN (side_dishes)`, for `side_dishes @> array[$1]`
- `pg_trgm` GIN on `name` and `description`, for "contains" search
- `recipe_ingredients (recipe_id, position)`

Side dish values are normalized on write: trimmed, lowercased and de-duplicated. A trigger or the form does this, so `Rizs` and `rizs ` match.

## 3. Security (RLS)

Helper function: `has_cookbook_role(cookbook_id uuid, roles text[]) returns boolean`. It is `security definer` and reads `cookbook_members` for `auth.uid()`, so the policies don't recurse into each other.

| Table | Read | Insert / update / delete |
|---|---|---|
| cookbooks | any member | update: owner. Delete: owner. Insert: only through the `create_cookbook()` RPC, then a trigger adds the creator as owner |
| cookbook_members | members of that cookbook | owner (an owner can't remove the last owner) |
| cookbook_invites | owner of the cookbook, or invitee (`email = auth.email()`) | owner creates and deletes. Accepting goes through an RPC |
| recipes, recipe_ingredients | any member | owner or editor |
| course_types, units, univ | everyone (including anon, for the login screen) | none (seed or dashboard only) |
| profiles | own row | own row |

## 4. Server-side functions (RPC)

- `accept_invite(invite_id)`: checks that the invite email matches `auth.email()`, inserts the member row and sets `accepted_at`.
- `generate_menu(cookbook_id, count int, speed text)`: `speed` is `'fast'`, `'slow'` or null. Runs `order by random() limit count`. Returns fewer rows if the cookbook doesn't have enough.
- `random_recipe(cookbook_id, is_fast bool?, course_type_id?, side_dish text?)`: returns one recipe and its ordered ingredients as JSON. Returns null if nothing matches.
- `side_dish_options(cookbook_id)`: `select distinct unnest(side_dishes)`. Fills the side-dish dropdown.
- `save_recipe(recipe jsonb, ingredients jsonb)`: upserts the recipe and replaces its ingredients in one transaction, so an edit can't save half a recipe.

## 5. Features → screens

| Route | Content |
|---|---|
| `/login` | Email and password sign-in. No sign-up form |
| `/set-password` | Where an invitation link lands: choose a password, then the app opens |
| `/recipes` | Cookbook switcher, search box, filters (speed, course type), paged list (5/10/25/50), delete with confirmation. Phones (under 768 px) get a simplified list with filters behind a "Szűrők" button; wide screens get a table with filters always shown. Course types and page sizes are chips, not dropdown menus: a long menu gets cut off on short screens, and Paper's page-size dropdown grabs focus on web |
| `/recipes/[id]` | Read-only details: cookbook, course type, speed, side dishes, ingredients, instructions |
| `/recipes/new`, `/recipes/[id]/edit` | Shared form. Name and cookbook are required (Zod, with NOT NULL in the database as backup). Ingredient rows can be added, removed and reordered. Side dishes are entered as chips |
| `/inspiration/menu` | Cookbook, count, speed (all / fast / not fast) → list of random recipes, with a "re-roll" button |
| `/inspiration/random` | Cookbook, speed, course type, side dish → one recipe with an ingredient checklist (local state) |
| `/settings` | Default cookbook, language, my cookbooks (create, rename, delete), members and invites, pending invites to accept |

The active cookbook is chosen in this order:
1. The one last used in this session
2. `profiles.default_cookbook_id`
3. The first cookbook the user is a member of

Registration is invite-only (decided 2026-12-14). Public sign-up is off in Auth; any signed-in user can invite an address from Settings, and inviting an unregistered address to a cookbook sends the same e-mail. The `invite-user` Edge Function calls the Auth admin invite; the new account is marked `needs_password` until a password is set.

A new account gets a first cookbook ("Saját receptek") and sets it as the default. If the user later has no cookbooks (they left or deleted them all), the screen asks them to create one.

Each ingredient shows as `quantity unit name (note)`. Quantities are formatted the Hungarian way (`0,5`, `1½`).

## 6. i18n

- On startup, the app fetches `univ` rows for the user's language (or `hu` before sign-in) into a `t(key)` store. Lookup order: the current language, then `hu`, then the key itself.
- The rows are cached in AsyncStorage so the app starts offline and fast. They are refreshed in the background.
- Course types and units get their labels from `univ` keys (`course.<code>`, `unit.<code>`).
- New `univ` texts go in a migration (`insert … on conflict do update`), because `seed.sql` only runs on a local reset.

## 7. Project structure

```
kukta/
  src/
    app/                     # Expo Router (SDK 58 keeps routes under src/app)
      _layout.tsx            # providers, auth gate (Stack.Protected)
      login.tsx
      (tabs)/_layout.tsx     # native tabs on iOS/Android, top bar on web
      (tabs)/recipes/        # index, [id], new, [id]/edit
      (tabs)/inspiration/    # index, menu, random
      (tabs)/settings/       # index, cookbooks/[id]
    components/              # app-tabs(.web), Screen, RecipeCard, RecipeTable, FilterSheet, Pager, IngredientEditor, Checklist...
    hooks/                   # useCookbooks, useProfile, useRecipes, useActiveCookbook...
    i18n/                    # t(), univ loader, hu.ts hardcoded labels
    lib/                     # supabase client, auth, theme, database.types.ts, zod schemas, quantity formatting
  supabase/
    migrations/              # schema, RLS, functions
    seed.sql                 # course_types, units, univ (hu)
    tests/smoke.sql          # RLS + RPC smoke test (rolls back)
  docs/PLAN.md
```

Types are generated with `npm run db:types` into `src/lib/database.types.ts`. The web build is a single-page app (`web.output: "single"`), which keeps Supabase auth simple and deploys as static files.

## 8. Phases

1. ✅ **Foundation:** set up Expo and the Supabase CLI (local dev through Docker), write the schema migrations, RLS and seed data, build auth, the `univ` loader and the tab shell. All RPCs from section 4 already exist in the first migration and are covered by `supabase/tests/smoke.sql`.
2. ✅ **Recipes, read:** list with paging, search and filters, cookbook switcher, view page, phone vs. wide layout. Local sample data: `npm run db:sample -- <email>`.
3. ✅ **Recipes, write:** form with the structured ingredient editor and side-dish chips, `save_recipe`, delete with confirmation.
4. ✅ **Cookbooks and settings:** create, rename and delete cookbooks, default cookbook, members and invites, accepting invites.
5. ✅ **Inspiration:** menu generator, random recipe with the checklist, side-dish options.
6. 🟡 **Release:** web is ready to self-host as a Docker image (see [DEPLOY.md](DEPLOY.md)); reference data moved from `seed.sql` into a migration so hosted databases get it; CI added. Mobile store builds (EAS, app identifiers) are postponed until the app is feature-complete. Original plan: web deploy (`expo export` → Vercel/Netlify), EAS builds to TestFlight and Play internal testing.

Testing:
- Vitest/Jest for helpers like quantity formatting and the Zod schemas.
- pgTAP or SQL tests for the RLS policies and RPC functions.
- Maestro for a few mobile end-to-end flows.

## 9. Still open (decide when we get there)

- Cookbook invites to people who already have an account appear in the app only (Settings → Meghívások, via `my_pending_invites()`); no e-mail is sent for those.
- Password reset is not built yet.
- Recipe photos (Supabase Storage). Not in the current scope.
- Scaling quantities by servings. Structured ingredients make this possible later.
- Languages besides Hungarian: the `univ` table supports them, but only `hu` gets seeded.
