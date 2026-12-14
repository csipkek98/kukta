-- Interface texts for creating, editing and deleting recipes (phase 3).

insert into public.univ (key, lang, text) values
  ('recipe.edit_title',               'hu', 'Recept szerkesztése'),
  ('recipe.basics',                   'hu', 'Alapadatok'),
  ('recipe.add_ingredient',           'hu', 'Hozzávaló hozzáadása'),
  ('recipe.quantity',                 'hu', 'Mennyiség'),
  ('recipe.unit',                     'hu', 'Egység'),
  ('recipe.no_unit',                  'hu', 'Nincs egység'),
  ('recipe.ingredient_name',          'hu', 'Hozzávaló'),
  ('recipe.note',                     'hu', 'Megjegyzés'),
  ('recipe.side_dish_add',            'hu', 'Köret hozzáadása'),
  ('recipe.side_dish_placeholder',    'hu', 'pl. rizs'),
  ('recipe.side_dish_suggestions',    'hu', 'Korábban használt köretek'),
  ('recipe.quantity_invalid',         'hu', 'Érvénytelen mennyiség (pl. 2, 1,5, ½, 1/2).'),
  ('recipe.ingredient_name_required', 'hu', 'Add meg a hozzávaló nevét.'),
  ('recipe.servings_invalid',         'hu', 'Pozitív egész szám legyen.'),
  ('recipe.deleted',                  'hu', 'Recept törölve: {name}'),
  ('recipe.delete_title',             'hu', 'Recept törlése'),
  ('recipe.move_up',                  'hu', 'Feljebb'),
  ('recipe.move_down',                'hu', 'Lejjebb'),
  ('recipe.remove',                   'hu', 'Eltávolítás'),
  ('recipe.choose',                   'hu', 'Válassz…'),
  ('recipe.read_only',                'hu', 'Ehhez a szakácskönyvhöz csak olvasási jogod van.'),
  ('recipe.no_editable_cookbook',     'hu', 'Nincs olyan szakácskönyved, amelybe receptet írhatnál.'),
  ('recipe.course_none',              'hu', 'Nincs megadva'),
  ('recipe.save_failed',              'hu', 'A mentés nem sikerült.'),
  ('recipe.delete_failed',            'hu', 'A törlés nem sikerült.')
on conflict (key, lang) do update set text = excluded.text;
