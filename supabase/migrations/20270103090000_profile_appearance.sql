-- The colour theme and light/dark mode are saved per account, so they follow the
-- user to every device. The theme id is checked in the app (new themes need no migration).
alter table public.profiles
  add column theme text not null default 'paprika',
  add column color_mode text not null default 'system'
    check (color_mode in ('system', 'light', 'dark'));

grant update (theme, color_mode) on public.profiles to authenticated;
