-- Admin-managed lists: the suggested side dishes and the units.
--
-- Side dish suggestions used to be a hard-coded list in the app plus every value anyone had
-- ever typed into a recipe, so a typo showed up as a suggestion for everybody. Now only the
-- rows of side_dish_presets are suggested; admins add and remove them in the app
-- (Settings → Admin → Side dishes). Units get the same treatment: the suggestions are the
-- rows of public.units, managed by admins (Settings → Admin → Units).
--
-- Recipes keep whatever they already hold: a removed preset or unit only stops being suggested.

-------------------------------------------------------------------------------
-- Side dish presets
-------------------------------------------------------------------------------

create table public.side_dish_presets (
  name       text primary key check (name = lower(trim(name)) and char_length(name) between 1 and 60),
  sort_order integer not null
);
comment on table public.side_dish_presets is 'Suggested side dishes. Changed by admins with admin_add_side_dish() / admin_delete_side_dish().';

alter table public.side_dish_presets enable row level security;
create policy "side_dish_presets readable" on public.side_dish_presets for select to authenticated using (true);

revoke all on public.side_dish_presets from anon, authenticated;
grant select on public.side_dish_presets to authenticated;

insert into public.side_dish_presets (name, sort_order) values
  ('főtt krumpli',           10),
  ('sült krumpli',           20),
  ('krumplipüré',            30),
  ('petrezselymes burgonya', 40),
  ('galuska',                50),
  ('tészta',                 60),
  ('rizs',                   70),
  ('barna rizs',             80),
  ('bulgur',                 90),
  ('kuszkusz',               100),
  ('savanyúság',             110),
  ('saláta',                 120),
  ('párolt zöldség',         130),
  ('párolt káposzta',        140)
on conflict (name) do nothing;

-- Adds a suggested side dish (stored trimmed and lowercase). Admins only.
create function public.admin_add_side_dish(p_name text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_name text := lower(trim(coalesce(p_name, '')));
begin
  if not public.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  if char_length(v_name) < 1 or char_length(v_name) > 60 then
    raise exception 'The name must be 1 to 60 characters' using errcode = '22023';
  end if;
  insert into public.side_dish_presets (name, sort_order)
  values (v_name, coalesce((select max(sort_order) from public.side_dish_presets), 0) + 10)
  on conflict (name) do nothing;
end;
$$;
revoke execute on function public.admin_add_side_dish(text) from public, anon;
grant execute on function public.admin_add_side_dish(text) to authenticated;

create function public.admin_delete_side_dish(p_name text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  delete from public.side_dish_presets where name = p_name;
end;
$$;
revoke execute on function public.admin_delete_side_dish(text) from public, anon;
grant execute on function public.admin_delete_side_dish(text) to authenticated;

-------------------------------------------------------------------------------
-- Units
-------------------------------------------------------------------------------

-- Adds a unit. The code is the label, trimmed and lowercase; the label itself is stored as the
-- interface text unit.<code> (editable afterwards in the text editor). Admins only.
create function public.admin_add_unit(p_label text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_label text := trim(coalesce(p_label, ''));
  v_code text := lower(trim(coalesce(p_label, '')));
begin
  if not public.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  if char_length(v_code) < 1 or char_length(v_code) > 30 then
    raise exception 'The unit must be 1 to 30 characters' using errcode = '22023';
  end if;
  insert into public.units (code, sort_order)
  values (v_code, coalesce((select max(sort_order) from public.units), 0) + 10)
  on conflict (code) do nothing;
  insert into public.univ (key, lang, text) values ('unit.' || v_code, 'hu', v_label)
  on conflict (key, lang) do nothing;
end;
$$;
revoke execute on function public.admin_add_unit(text) from public, anon;
grant execute on function public.admin_add_unit(text) to authenticated;

-- Removes a unit from the suggestions. Recipes and carts that use it keep it, and its label stays.
create function public.admin_delete_unit(p_code text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  delete from public.units where code = p_code;
end;
$$;
revoke execute on function public.admin_delete_unit(text) from public, anon;
grant execute on function public.admin_delete_unit(text) to authenticated;

-------------------------------------------------------------------------------
-- Interface texts
-------------------------------------------------------------------------------

insert into public.univ (key, lang, text) values
  ('admin.side_dishes_entry',   'hu', 'Köretek'),
  ('admin.side_dishes_title',   'hu', 'Javasolt köretek'),
  ('admin.side_dishes_hint',    'hu', 'Ezeket a köreteket javasolja az alkalmazás egy recept szerkesztésekor. A receptekre ez nincs hatással: ami már egy receptnél szerepel, az ott marad.'),
  ('admin.side_dish_add',       'hu', 'Új köret'),
  ('admin.side_dish_invalid',   'hu', 'A név 1 és 60 karakter között legyen.'),
  ('admin.units_entry',         'hu', 'Mértékegységek'),
  ('admin.units_title',         'hu', 'Mértékegységek'),
  ('admin.units_hint',          'hu', 'Ezeket a mértékegységeket javasolja az alkalmazás a hozzávalóknál. Aki ezeken kívül mást ír be, annak az megmarad a receptjében, de nem kerül a javaslatok közé.'),
  ('admin.unit_add',            'hu', 'Új mértékegység'),
  ('admin.unit_invalid',        'hu', 'A név 1 és 30 karakter között legyen.'),
  ('admin.search',              'hu', 'Keresés'),
  ('admin.delete_item',        'hu', 'Törlés a javaslatok közül')
on conflict (key, lang) do update set text = excluded.text;
