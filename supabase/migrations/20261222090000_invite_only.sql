-- Invite-only registration: interface texts. (Sign-ups are switched off in the
-- Auth settings and invitations are sent by the invite-user Edge Function.)

insert into public.univ (key, lang, text) values
  ('auth.invite_only',            'hu', 'Regisztrálni csak meghívóval lehet.'),
  ('auth.link_invalid',           'hu', 'A meghívó link érvénytelen vagy lejárt. Kérj új meghívót.'),
  ('auth.set_password',           'hu', 'Állíts be jelszót'),
  ('auth.set_password_hint',      'hu', 'Ezzel tudsz majd belépni: {email}'),
  ('auth.save_password',          'hu', 'Jelszó mentése'),
  ('invite.title',                'hu', 'Meghívás a Kuktába'),
  ('invite.hint',                 'hu', 'A meghívott e-mailben kap egy linket, amellyel regisztrálhat.'),
  ('invite.send',                 'hu', 'Meghívó küldése'),
  ('invite.sent',                 'hu', 'Meghívó e-mail elküldve: {email}'),
  ('invite.already_registered',   'hu', 'Ezzel a címmel már van fiók.'),
  ('invite.rate_limited',         'hu', 'Túl sok levél ment ki. Próbáld újra később.'),
  ('invite.failed',               'hu', 'A meghívó e-mailt nem sikerült elküldeni.'),
  ('cookbook.invite_sent',        'hu', 'Meghívva: {email}'),
  ('cookbook.invite_hint',        'hu', 'Ha még nincs fiókja, e-mailben kap meghívót a regisztrációhoz. A szakácskönyvet belépés után, a Beállítások oldalon fogadhatja el.')
on conflict (key, lang) do update set text = excluded.text;
