-- Open cookbook invites pop up in the app.

insert into public.univ (key, lang, text) values
  ('invite.later',          'hu', 'Később'),
  ('cookbook.invite_hint',  'hu', 'A meghívást az alkalmazásban kapja meg, és ott fogadhatja el. Akinek még nincs fiókja, azt előbb a Beállításokban hívd meg a Kuktába.')
on conflict (key, lang) do update set text = excluded.text;
