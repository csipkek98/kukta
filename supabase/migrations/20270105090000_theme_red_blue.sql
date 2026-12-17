-- Names of the red and blue themes in Settings.
insert into public.univ (key, lang, text) values
  ('theme.red',  'hu', 'Tűzpiros'),
  ('theme.blue', 'hu', 'Királykék')
on conflict (key, lang) do update set text = excluded.text;
