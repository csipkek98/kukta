-- Texts for the theme and light/dark mode choice in Settings.
insert into public.univ (key, lang, text) values
  ('settings.appearance', 'hu', 'Megjelenés'),
  ('appearance.system',   'hu', 'Rendszer'),
  ('appearance.light',    'hu', 'Világos'),
  ('appearance.dark',     'hu', 'Sötét'),
  ('theme.paprika',       'hu', 'Paprika'),
  ('theme.forest',        'hu', 'Erdő'),
  ('theme.ocean',         'hu', 'Óceán'),
  ('theme.lavender',      'hu', 'Levendula'),
  ('theme.sunset',        'hu', 'Naplemente'),
  ('theme.rose',          'hu', 'Rózsa'),
  ('theme.teal',          'hu', 'Türkiz')
on conflict (key, lang) do update set text = excluded.text;
