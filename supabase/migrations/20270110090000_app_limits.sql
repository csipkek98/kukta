-- Size and quantity limits, kept in a table so an admin can change them in the app
-- (Settings → Admin → Limits). Far above what a household needs: they only stop an
-- invited account that turns hostile (or a client bug) from bloating the database.
--
-- Existing rows are not re-checked; every new insert and update must obey the limits.
-- Admins can also edit the interface texts (univ) from the app.

-------------------------------------------------------------------------------
-- Limits table
-------------------------------------------------------------------------------

create table public.app_limits (
  key        text primary key,
  value      integer not null check (value between 1 and 1000000),
  updated_at timestamptz not null default now()
);
comment on table public.app_limits is 'Label: univ key limit.<key>. Changed by admins with admin_set_limit().';

alter table public.app_limits enable row level security;
create policy "app_limits readable" on public.app_limits for select to authenticated using (true);

revoke all on public.app_limits from anon, authenticated;
grant select on public.app_limits to authenticated;

insert into public.app_limits (key, value) values
  ('recipe_name_len',          200),
  ('recipe_description_len',   5000),
  ('recipe_instructions_len',  20000),
  ('recipe_side_dishes_count', 30),
  ('recipe_side_dishes_len',   1000),
  ('ingredient_name_len',      200),
  ('ingredient_note_len',      500),
  ('cookbook_name_len',        100),
  ('display_name_len',         100),
  ('ingredients_per_recipe',   100),
  ('recipes_per_cookbook',     5000),
  ('cart_recipes',             100),
  ('cookbooks_per_user',       30),
  ('photos_per_cookbook',      2000)
on conflict (key) do nothing;

-- The limit for a key, or null (no limit) when there is no such row.
create function public.limit_of(p_key text) returns integer
language sql stable security definer set search_path = ''
as $$
  select l.value from public.app_limits l where l.key = p_key;
$$;
revoke execute on function public.limit_of(text) from public, anon;
grant execute on function public.limit_of(text) to authenticated, service_role;

-------------------------------------------------------------------------------
-- Length limits (one trigger function for every table)
-- Trigger arguments: 'column:limit_key' pairs.
-------------------------------------------------------------------------------

create function public.enforce_text_limits() returns trigger
language plpgsql set search_path = ''
as $$
declare
  v_arg text;
  v_column text;
  v_key text;
  v_limit integer;
  v_text text;
begin
  foreach v_arg in array tg_argv loop
    v_column := split_part(v_arg, ':', 1);
    v_key := split_part(v_arg, ':', 2);
    v_text := to_jsonb(new) ->> v_column;
    v_limit := public.limit_of(v_key);
    if v_text is not null and v_limit is not null and char_length(v_text) > v_limit then
      raise exception '% is too long (at most % characters)', v_column, v_limit using errcode = '54000';
    end if;
  end loop;
  return new;
end;
$$;

create trigger cookbooks_text_limits
  before insert or update of name on public.cookbooks
  for each row execute function public.enforce_text_limits('name:cookbook_name_len');

create trigger recipes_text_limits
  before insert or update of name, description, instructions on public.recipes
  for each row execute function public.enforce_text_limits(
    'name:recipe_name_len', 'description:recipe_description_len', 'instructions:recipe_instructions_len');

create trigger recipe_ingredients_text_limits
  before insert or update of name, note on public.recipe_ingredients
  for each row execute function public.enforce_text_limits(
    'name:ingredient_name_len', 'note:ingredient_note_len');

-- The cart copies recipes, but the user may also write to it directly.
create trigger cart_recipes_text_limits
  before insert or update of name on public.cart_recipes
  for each row execute function public.enforce_text_limits('name:recipe_name_len');

create trigger cart_items_text_limits
  before insert or update of name, note on public.cart_items
  for each row execute function public.enforce_text_limits(
    'name:ingredient_name_len', 'note:ingredient_note_len');

create trigger profiles_text_limits
  before insert or update of display_name on public.profiles
  for each row execute function public.enforce_text_limits('display_name:display_name_len');

alter table public.recipe_ingredients
  add constraint recipe_ingredients_quantity_max check (quantity is null or quantity < 1000000000) not valid;

-------------------------------------------------------------------------------
-- Count limits
-------------------------------------------------------------------------------

-- Side dishes: how many, and their total length.
create function public.enforce_side_dish_limits() returns trigger
language plpgsql set search_path = ''
as $$
declare
  v_count integer := public.limit_of('recipe_side_dishes_count');
  v_len integer := public.limit_of('recipe_side_dishes_len');
begin
  if v_count is not null and cardinality(new.side_dishes) > v_count then
    raise exception 'Too many side dishes (at most %)', v_count using errcode = '54000';
  end if;
  if v_len is not null and char_length(array_to_string(new.side_dishes, ',')) > v_len then
    raise exception 'Side dishes are too long (at most % characters in total)', v_len using errcode = '54000';
  end if;
  return new;
end;
$$;

create trigger recipes_side_dish_limits
  before insert or update of side_dishes on public.recipes
  for each row execute function public.enforce_side_dish_limits();

create function public.limit_ingredients_per_recipe() returns trigger
language plpgsql set search_path = ''
as $$
declare
  v_limit integer := public.limit_of('ingredients_per_recipe');
begin
  if v_limit is not null
     and (select count(*) from public.recipe_ingredients i where i.recipe_id = new.recipe_id) >= v_limit then
    raise exception 'A recipe can have at most % ingredients', v_limit using errcode = '54000';
  end if;
  return new;
end;
$$;

create trigger recipe_ingredients_limit
  before insert on public.recipe_ingredients
  for each row execute function public.limit_ingredients_per_recipe();

-- Security definer: the count must include every recipe, whatever RLS shows the caller.
create function public.limit_recipes_per_cookbook() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_limit integer := public.limit_of('recipes_per_cookbook');
begin
  if v_limit is not null
     and (tg_op = 'INSERT' or new.cookbook_id is distinct from old.cookbook_id)
     and (select count(*) from public.recipes r where r.cookbook_id = new.cookbook_id) >= v_limit
  then
    raise exception 'A cookbook can have at most % recipes', v_limit using errcode = '54000';
  end if;
  return new;
end;
$$;

create trigger recipes_limit_per_cookbook
  before insert or update of cookbook_id on public.recipes
  for each row execute function public.limit_recipes_per_cookbook();

create function public.limit_cart_recipes() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_limit integer := public.limit_of('cart_recipes');
begin
  if v_limit is not null
     and (select count(*) from public.cart_recipes c where c.user_id = new.user_id) >= v_limit then
    raise exception 'The cart can hold at most % recipes', v_limit using errcode = '54000';
  end if;
  return new;
end;
$$;

create trigger cart_recipes_limit
  before insert on public.cart_recipes
  for each row execute function public.limit_cart_recipes();

create or replace function public.create_cookbook(p_name text) returns public.cookbooks
language plpgsql security definer set search_path = ''
as $$
declare
  v_row public.cookbooks;
  v_limit integer := public.limit_of('cookbooks_per_user');
begin
  if (select auth.uid()) is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if public.is_read_only() then
    raise exception 'Read-only account' using errcode = '42501';
  end if;
  if v_limit is not null
     and (select count(*) from public.cookbooks c where c.created_by = (select auth.uid())) >= v_limit then
    raise exception 'At most % cookbooks per account', v_limit using errcode = '54000';
  end if;
  insert into public.cookbooks (name, created_by)
  values (trim(p_name), (select auth.uid()))
  returning * into v_row;
  return v_row;
end;
$$;

-- Photos per cookbook folder (a recipe has one photo; this caps stray uploads).
-- Security definer: a policy on storage.objects cannot query storage.objects itself (recursion).
create function public.photo_upload_allowed(p_name text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select (select count(*) from storage.objects o
          where o.bucket_id = 'recipe-images' and o.name like split_part(p_name, '/', 1) || '/%')
         < coalesce(public.limit_of('photos_per_cookbook'), 2147483647);
$$;
revoke execute on function public.photo_upload_allowed(text) from public, anon;
grant execute on function public.photo_upload_allowed(text) to authenticated;

create policy "recipe images: upload limit" on storage.objects
  as restrictive for insert to authenticated
  with check (bucket_id <> 'recipe-images' or public.photo_upload_allowed(name));

-------------------------------------------------------------------------------
-- Admin functions: limits and interface texts
-------------------------------------------------------------------------------

-- Changes the value of an existing limit. Admins only.
create function public.admin_set_limit(p_key text, p_value integer) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  if p_value is null or p_value < 1 or p_value > 1000000 then
    raise exception 'The value must be between 1 and 1000000' using errcode = '22023';
  end if;
  update public.app_limits set value = p_value, updated_at = now() where key = p_key;
  if not found then
    raise exception 'No such limit' using errcode = 'P0002';
  end if;
end;
$$;
revoke execute on function public.admin_set_limit(text, integer) from public, anon;
grant execute on function public.admin_set_limit(text, integer) to authenticated;

-- Adds or changes one interface text (key + language). Admins only.
-- Note: a later migration that re-inserts the same key overwrites the edited text.
create function public.admin_set_univ(p_key text, p_lang text, p_text text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  if coalesce(trim(p_key), '') = '' or coalesce(trim(p_lang), '') = '' then
    raise exception 'Key and language are required' using errcode = '22023';
  end if;
  if p_text is null or trim(p_text) = '' or char_length(p_text) > 2000 then
    raise exception 'The text must be 1 to 2000 characters' using errcode = '22023';
  end if;
  insert into public.univ (key, lang, text) values (p_key, p_lang, p_text)
  on conflict (key, lang) do update set text = excluded.text;
end;
$$;
revoke execute on function public.admin_set_univ(text, text, text) from public, anon;
grant execute on function public.admin_set_univ(text, text, text) to authenticated;

-------------------------------------------------------------------------------
-- Interface texts
-------------------------------------------------------------------------------

insert into public.univ (key, lang, text) values
  ('admin.panel_title',            'hu', 'Admin panel'),
  ('admin.limits_entry',            'hu', 'Korlátok'),
  ('admin.limits_title',            'hu', 'Korlátok'),
  ('admin.limits_hint',             'hu', 'Itt állíthatod be, mennyi szöveget és hány elemet lehet elmenteni.'),
  ('admin.limits_hint_example',    'hu', 'Például: egy recept leírásának hossza, vagy a receptek száma egy szakácskönyvben.'),
  ('admin.limits_hint_scope',      'hu', 'A változtatás csak az ezután mentett adatokra érvényes. Ami már el van mentve, az megmarad akkor is, ha hosszabb a korlátnál.'),
  ('admin.limit_value',             'hu', 'Új érték'),
  ('admin.limit_invalid',           'hu', 'Egész szám legyen 1 és 1 000 000 között.'),
  ('admin.texts_entry',             'hu', 'Felület szövegei'),
  ('admin.texts_title',             'hu', 'Felület szövegei'),
  ('admin.texts_hint',              'hu', 'Az alkalmazás szövegei. Egy későbbi frissítés felülírhatja a megváltoztatott szöveget.'),
  ('admin.texts_search',            'hu', 'Keresés kulcs vagy szöveg alapján'),
  ('admin.text_value',              'hu', 'Szöveg'),
  ('admin.text_missing',            'hu', '(nincs ezen a nyelven)'),
  ('admin.text_invalid',            'hu', 'A szöveg 1 és 2000 karakter között legyen.'),
  ('admin.more_results',            'hu', '+{count} további találat, szűkítsd a keresést.'),
  ('limit.recipe_name_len',          'hu', 'Recept neve (karakter)'),
  ('limit.recipe_description_len',   'hu', 'Recept leírása (karakter)'),
  ('limit.recipe_instructions_len',  'hu', 'Elkészítés (karakter)'),
  ('limit.recipe_side_dishes_count', 'hu', 'Köretek száma receptenként'),
  ('limit.recipe_side_dishes_len',   'hu', 'Köretek együttes hossza (karakter)'),
  ('limit.ingredient_name_len',      'hu', 'Hozzávaló neve (karakter)'),
  ('limit.ingredient_note_len',      'hu', 'Hozzávaló megjegyzése (karakter)'),
  ('limit.cookbook_name_len',        'hu', 'Szakácskönyv neve (karakter)'),
  ('limit.display_name_len',         'hu', 'Megjelenítési név (karakter)'),
  ('limit.ingredients_per_recipe',   'hu', 'Hozzávalók receptenként'),
  ('limit.recipes_per_cookbook',     'hu', 'Receptek szakácskönyvenként'),
  ('limit.cart_recipes',             'hu', 'Receptek a kosárban'),
  ('limit.cookbooks_per_user',       'hu', 'Szakácskönyvek felhasználónként'),
  ('limit.photos_per_cookbook',      'hu', 'Fotók szakácskönyvenként')
on conflict (key, lang) do update set text = excluded.text;
