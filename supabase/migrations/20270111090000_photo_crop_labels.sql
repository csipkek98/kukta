insert into public.univ (key, lang, text) values
  ('recipe.photo_crop_title', 'hu', 'Válaszd ki a kép részletét'),
  ('recipe.photo_crop_hint',  'hu', 'Húzd és csippentsd a képet a kerethez.'),
  ('recipe.photo_crop_done',  'hu', 'Kész')
on conflict (key, lang) do update set text = excluded.text;
