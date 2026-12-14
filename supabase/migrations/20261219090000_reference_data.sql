-- Reference data: course types, units and the base Hungarian interface texts.
-- Moved here from seed.sql, because seed.sql only runs on a local reset and a
-- hosted database (supabase db push) would otherwise start without them.
-- Idempotent: rows that already exist are left alone.

insert into public.course_types (id, code, sort_order) values
  (1,  'soup',      10),
  (2,  'starter',   20),
  (3,  'main',      30),
  (4,  'side',      40),
  (5,  'salad',     50),
  (6,  'sauce',     60),
  (7,  'dessert',   70),
  (8,  'breakfast', 80),
  (9,  'snack',     90),
  (10, 'drink',     100),
  (11, 'other',     110)
on conflict do nothing;
insert into public.units (code, sort_order) values
  ('g',       10),
  ('dkg',     20),
  ('kg',      30),
  ('ml',      40),
  ('cl',      50),
  ('dl',      60),
  ('l',       70),
  ('kk',      80),
  ('tk',      90),
  ('ek',      100),
  ('bogre',   110),
  ('csipet',  120),
  ('db',      130),
  ('gerezd',  140),
  ('fej',     150),
  ('szelet',  160),
  ('marek',   170),
  ('csomag',  180),
  ('doboz',   190),
  ('csokor',  200)
on conflict do nothing;
insert into public.univ (key, lang, text) values
  -- App and navigation
  ('app.name',                 'hu', 'Kukta'),
  ('tab.recipes',              'hu', 'Receptek'),
  ('tab.inspiration',          'hu', 'Ötletek'),
  ('tab.settings',             'hu', 'Beállítások'),

  -- Common
  ('common.save',              'hu', 'Mentés'),
  ('common.cancel',            'hu', 'Mégse'),
  ('common.delete',            'hu', 'Törlés'),
  ('common.edit',              'hu', 'Szerkesztés'),
  ('common.back',              'hu', 'Vissza'),
  ('common.loading',           'hu', 'Betöltés…'),
  ('common.error',             'hu', 'Hiba történt'),
  ('common.retry',             'hu', 'Újra'),
  ('common.yes',               'hu', 'Igen'),
  ('common.no',                'hu', 'Nem'),
  ('common.all',               'hu', 'Mind'),
  ('common.coming_soon',       'hu', 'Hamarosan…'),

  -- Auth
  ('auth.title',               'hu', 'Bejelentkezés'),
  ('auth.email',               'hu', 'E-mail cím'),
  ('auth.password',            'hu', 'Jelszó'),
  ('auth.sign_in',             'hu', 'Belépés'),
  ('auth.sign_up',             'hu', 'Regisztráció'),
  ('auth.sign_out',            'hu', 'Kijelentkezés'),
  ('auth.no_account',          'hu', 'Nincs még fiókod? Regisztrálj!'),
  ('auth.have_account',        'hu', 'Van már fiókod? Lépj be!'),
  ('auth.check_email',         'hu', 'Nézd meg a postafiókodat a megerősítő levélért.'),
  ('auth.invalid',             'hu', 'Hibás e-mail cím vagy jelszó.'),
  ('auth.password_too_short',  'hu', 'A jelszó legalább 6 karakter legyen.'),

  -- Recipes
  ('recipe.list_title',        'hu', 'Receptek'),
  ('recipe.name',              'hu', 'Név'),
  ('recipe.description',       'hu', 'Leírás'),
  ('recipe.instructions',      'hu', 'Elkészítés'),
  ('recipe.cookbook',          'hu', 'Szakácskönyv'),
  ('recipe.course_type',       'hu', 'Fogás'),
  ('recipe.is_fast',           'hu', 'Gyors'),
  ('recipe.speed',             'hu', 'Elkészítési idő'),
  ('recipe.speed_fast',        'hu', 'Gyors'),
  ('recipe.speed_slow',        'hu', 'Lassú'),
  ('recipe.side_dishes',       'hu', 'Köret'),
  ('recipe.servings',          'hu', 'Adag'),
  ('recipe.ingredients',       'hu', 'Hozzávalók'),
  ('recipe.search',            'hu', 'Keresés névben vagy leírásban'),
  ('recipe.new',               'hu', 'Új recept'),
  ('recipe.empty',             'hu', 'Ebben a szakácskönyvben még nincs recept.'),
  ('recipe.delete_confirm',    'hu', 'Biztosan törlöd ezt a receptet?'),
  ('recipe.per_page',          'hu', 'Találat oldalanként'),
  ('recipe.name_required',     'hu', 'A név megadása kötelező.'),
  ('recipe.cookbook_required', 'hu', 'Válassz szakácskönyvet.'),

  -- Inspiration
  ('inspiration.menu',         'hu', 'Menü generátor'),
  ('inspiration.random',       'hu', 'Véletlen recept'),
  ('inspiration.count',        'hu', 'Receptek száma'),
  ('inspiration.generate',     'hu', 'Mehet!'),
  ('inspiration.again',        'hu', 'Másikat!'),
  ('inspiration.no_match',     'hu', 'Nincs a feltételeknek megfelelő recept.'),

  -- Settings
  ('settings.title',           'hu', 'Beállítások'),
  ('settings.default_cookbook','hu', 'Alapértelmezett szakácskönyv'),
  ('settings.language',        'hu', 'Nyelv'),
  ('settings.cookbooks',       'hu', 'Szakácskönyveim'),
  ('settings.signed_in_as',    'hu', 'Bejelentkezve:'),

  -- Course types
  ('course.soup',              'hu', 'Leves'),
  ('course.starter',           'hu', 'Előétel'),
  ('course.main',              'hu', 'Főétel'),
  ('course.side',              'hu', 'Köret'),
  ('course.salad',             'hu', 'Saláta'),
  ('course.sauce',             'hu', 'Szósz, mártás'),
  ('course.dessert',           'hu', 'Desszert'),
  ('course.breakfast',         'hu', 'Reggeli'),
  ('course.snack',             'hu', 'Nasi'),
  ('course.drink',             'hu', 'Ital'),
  ('course.other',             'hu', 'Egyéb'),

  -- Units (short labels shown next to quantities)
  ('unit.g',                   'hu', 'g'),
  ('unit.dkg',                 'hu', 'dkg'),
  ('unit.kg',                  'hu', 'kg'),
  ('unit.ml',                  'hu', 'ml'),
  ('unit.cl',                  'hu', 'cl'),
  ('unit.dl',                  'hu', 'dl'),
  ('unit.l',                   'hu', 'l'),
  ('unit.kk',                  'hu', 'kk'),
  ('unit.tk',                  'hu', 'tk'),
  ('unit.ek',                  'hu', 'ek'),
  ('unit.bogre',               'hu', 'bögre'),
  ('unit.csipet',              'hu', 'csipet'),
  ('unit.db',                  'hu', 'db'),
  ('unit.gerezd',              'hu', 'gerezd'),
  ('unit.fej',                 'hu', 'fej'),
  ('unit.szelet',              'hu', 'szelet'),
  ('unit.marek',               'hu', 'marék'),
  ('unit.csomag',              'hu', 'csomag'),
  ('unit.doboz',               'hu', 'doboz'),
  ('unit.csokor',              'hu', 'csokor')
on conflict do nothing;