-- Latest released mobile version per platform. The APK workflow writes it with
-- the service key after a build; the app compares it with its own version and
-- warns when it is outdated.

create table if not exists public.app_release (
  platform       text primary key,
  latest_version text not null,
  download_url   text,
  updated_at     timestamptz not null default now()
);

alter table public.app_release enable row level security;

-- Read-only for everyone signed in; writes only with the service key (bypasses RLS).
drop policy if exists "app_release readable" on public.app_release;
create policy "app_release readable" on public.app_release
  for select to authenticated using (true);

insert into public.app_release (platform, latest_version) values ('android', '0.0.0')
on conflict (platform) do nothing;

insert into public.univ (key, lang, text) values
  ('update.title',        'hu', 'Új verzió érhető el'),
  ('update.outdated',     'hu', 'Elavult mobil verzióval rendelkezik, kérem frissítse az alkalmazást.'),
  ('update.outdated_short', 'hu', 'Elavult verzió, kérem frissítse az alkalmazást'),
  ('update.mobile_version', 'hu', 'Mobil verzió {version}'),
  ('update.download',     'hu', 'Letöltés'),
  ('update.ok',           'hu', 'Rendben')
on conflict (key, lang) do update set text = excluded.text;
