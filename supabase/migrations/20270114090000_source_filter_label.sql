insert into public.univ (key, lang, text) values
  ('recipe.source_filter', 'hu', 'Recept forrása')
on conflict (key, lang) do update set text = excluded.text;
