-- Interface texts for the recipe list and recipe page (phase 2).
-- New univ texts go into migrations (seed.sql only runs on a local reset).

insert into public.univ (key, lang, text) values
  ('recipe.filters',          'hu', 'Szűrők'),
  ('recipe.course_any',       'hu', 'Minden fogás'),
  ('recipe.speed_any',        'hu', 'Bármilyen'),
  ('recipe.no_results',       'hu', 'Nincs a keresésnek megfelelő recept.'),
  ('recipe.not_found',        'hu', 'A recept nem található.'),
  ('recipe.page_range',       'hu', '{from}–{to} / {count}'),
  ('recipe.switch_cookbook',  'hu', 'Szakácskönyv váltása'),
  ('recipe.no_cookbook',      'hu', 'Még nincs szakácskönyved.'),
  ('recipe.servings_count',   'hu', '{count} adag'),
  ('recipe.no_ingredients',   'hu', 'Nincsenek hozzávalók megadva.'),
  ('recipe.clear_filters',    'hu', 'Szűrők törlése')
on conflict (key, lang) do update set text = excluded.text;
