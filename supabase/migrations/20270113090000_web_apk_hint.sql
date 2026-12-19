-- Settings footer shown to Android browser visitors (not the installed app).
insert into public.univ (key, lang, text) values
  ('update.web_hint',     'hu', 'A jobb mobilos élmény érdekében kérlek töltsd le az appot!'),
  ('update.download_apk', 'hu', 'Letöltés (APK)')
on conflict (key, lang) do update set text = excluded.text;
