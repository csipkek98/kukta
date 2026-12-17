-- Interface texts for scaling ingredient quantities by servings on the recipe page.
insert into public.univ (key, lang, text) values
  ('recipe.scale_title',    'hu', 'Adagok száma'),
  ('recipe.scale_less',     'hu', 'Kevesebb adag'),
  ('recipe.scale_more',     'hu', 'Több adag'),
  ('recipe.scale_reset',    'hu', 'Eredeti adagszám')
on conflict (key, lang) do update set text = excluded.text;
