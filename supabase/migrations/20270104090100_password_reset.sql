-- Password reset (forgotten password): interface texts.

insert into public.univ (key, lang, text) values
  ('auth.forgot_password',   'hu', 'Elfelejtett jelszó'),
  ('auth.reset_need_email',  'hu', 'Add meg az e-mail címedet a jelszó visszaállításához.'),
  ('auth.reset_sent',        'hu', 'Ha az e-mail cím regisztrálva van, elküldtük a jelszó-visszaállító linket.'),
  ('auth.reset_title',       'hu', 'Új jelszó beállítása'),
  ('auth.reset_hint',        'hu', 'Új jelszó ehhez a fiókhoz: {email}')
on conflict (key, lang) do update set text = excluded.text;
