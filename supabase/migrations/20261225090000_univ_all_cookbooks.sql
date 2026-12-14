-- Recipe list: search every cookbook of the user at once.

insert into public.univ (key, lang, text) values
  ('recipe.all_cookbooks',  'hu', 'Minden szakácskönyv')
on conflict (key, lang) do update set text = excluded.text;
