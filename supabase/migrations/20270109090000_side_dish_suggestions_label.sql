-- Side dish suggestions now include common defaults, not only previously used ones.

insert into public.univ (key, lang, text) values
  ('recipe.side_dish_suggestions', 'hu', 'Javasolt köretek')
on conflict (key, lang) do update set text = excluded.text;
