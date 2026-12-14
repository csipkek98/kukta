-- Interface texts for meal inspiration (phase 5).

insert into public.univ (key, lang, text) values
  ('inspiration.menu_hint',         'hu', 'Néhány véletlenszerűen választott recept egy szakácskönyvből.'),
  ('inspiration.random_hint',       'hu', 'Egy véletlen recept a megadott feltételek szerint, kipipálható hozzávalókkal.'),
  ('inspiration.fewer_found',       'hu', 'Csak {count} recept felelt meg a feltételeknek.'),
  ('inspiration.open_recipe',       'hu', 'Recept megnyitása'),
  ('inspiration.side_any',          'hu', 'Bármilyen köret'),
  ('inspiration.checked',           'hu', '{done}/{total} kipipálva'),
  ('inspiration.reset_checks',      'hu', 'Pipák törlése'),
  ('inspiration.ingredients_check', 'hu', 'Hozzávalók – pipáld ki, ami megvan'),
  ('inspiration.decrease',          'hu', 'Kevesebb'),
  ('inspiration.increase',          'hu', 'Több')
on conflict (key, lang) do update set text = excluded.text;
