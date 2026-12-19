insert into public.univ (key, lang, text) values
  ('settings.version', 'hu', 'Verzió {version}')
on conflict (key, lang) do update set text = excluded.text;
