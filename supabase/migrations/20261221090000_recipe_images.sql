-- One photo per recipe, stored in a private Storage bucket.
-- Object names are <cookbook_id>/<random uuid>.jpg, where the cookbook is the one
-- the photo was uploaded to. A recipe keeps its photo when it moves to another
-- cookbook, so reading is also allowed through the recipe that references it.

alter table public.recipes
  add column image_path text
  check (image_path ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.jpg$');
create index recipes_image_path_idx on public.recipes (image_path) where image_path is not null;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('recipe-images', 'recipe-images', false, 5242880, array['image/jpeg']);

-- The cookbook an object was uploaded to, or null if the name has another shape.
create function public.recipe_image_cookbook(p_name text) returns uuid
language sql immutable set search_path = ''
as $$
  select case
    when p_name ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/' then split_part(p_name, '/', 1)::uuid
  end;
$$;

-- Security definer: must also see references from cookbooks hidden from the caller.
create function public.recipe_image_in_use(p_name text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.recipes r where r.image_path = p_name);
$$;
revoke execute on function public.recipe_image_in_use(text) from public, anon;
grant execute on function public.recipe_image_in_use(text) to authenticated;

-- Attaching a photo requires write access to the cookbook it was uploaded to;
-- otherwise pointing at another cookbook's object would grant read access to it.
create function public.check_recipe_image() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.image_path is not null
     and (tg_op = 'INSERT' or new.image_path is distinct from old.image_path)
     and (select auth.uid()) is not null
     and not public.has_cookbook_role(public.recipe_image_cookbook(new.image_path), array['owner', 'editor'])
  then
    raise exception 'Not allowed to use this image' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger recipes_check_image
  before insert or update of image_path on public.recipes
  for each row execute function public.check_recipe_image();

-- The subquery runs under the caller's RLS, so it only finds readable recipes.
create policy "recipe images: members read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'recipe-images'
    and (
      public.has_cookbook_role(public.recipe_image_cookbook(name))
      or exists (select 1 from public.recipes r where r.image_path = storage.objects.name)
    )
  );

create policy "recipe images: editors upload" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'recipe-images'
    and public.has_cookbook_role(public.recipe_image_cookbook(name), array['owner', 'editor'])
  );

-- Only photos no recipe uses any more; the app removes them after saving the recipe.
create policy "recipe images: editors delete unused" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'recipe-images'
    and public.has_cookbook_role(public.recipe_image_cookbook(name), array['owner', 'editor'])
    and not public.recipe_image_in_use(name)
  );

-- save_recipe also stores image_path. A payload without the key leaves it unchanged.
create or replace function public.save_recipe(p_recipe jsonb, p_ingredients jsonb default '[]')
returns uuid
language plpgsql set search_path = ''
as $$
declare
  v_id uuid := nullif(p_recipe ->> 'id', '')::uuid;
  v_side_dishes text[] := coalesce(
    array(select jsonb_array_elements_text(coalesce(p_recipe -> 'side_dishes', '[]'::jsonb))),
    '{}'
  );
begin
  if v_id is null then
    insert into public.recipes
      (cookbook_id, name, description, instructions, is_fast, course_type_id, side_dishes, servings, image_path)
    values (
      (p_recipe ->> 'cookbook_id')::uuid,
      trim(p_recipe ->> 'name'),
      nullif(trim(p_recipe ->> 'description'), ''),
      nullif(trim(p_recipe ->> 'instructions'), ''),
      coalesce((p_recipe ->> 'is_fast')::boolean, false),
      (p_recipe ->> 'course_type_id')::smallint,
      v_side_dishes,
      (p_recipe ->> 'servings')::smallint,
      p_recipe ->> 'image_path'
    )
    returning id into v_id;
  else
    update public.recipes set
      cookbook_id    = (p_recipe ->> 'cookbook_id')::uuid,
      name           = trim(p_recipe ->> 'name'),
      description    = nullif(trim(p_recipe ->> 'description'), ''),
      instructions   = nullif(trim(p_recipe ->> 'instructions'), ''),
      is_fast        = coalesce((p_recipe ->> 'is_fast')::boolean, false),
      course_type_id = (p_recipe ->> 'course_type_id')::smallint,
      side_dishes    = v_side_dishes,
      servings       = (p_recipe ->> 'servings')::smallint,
      image_path     = case when p_recipe ? 'image_path' then p_recipe ->> 'image_path' else image_path end
    where id = v_id;

    if not found then
      raise exception 'Recipe not found' using errcode = 'P0002';
    end if;

    delete from public.recipe_ingredients where recipe_id = v_id;
  end if;

  insert into public.recipe_ingredients (recipe_id, position, quantity, unit_code, name, note)
  select
    v_id,
    (row_number() over (order by t.ord) - 1)::smallint,
    nullif(t.e ->> 'quantity', '')::numeric,
    nullif(t.e ->> 'unit_code', ''),
    trim(t.e ->> 'name'),
    nullif(trim(t.e ->> 'note'), '')
  from jsonb_array_elements(coalesce(p_ingredients, '[]'::jsonb)) with ordinality as t(e, ord)
  where coalesce(trim(t.e ->> 'name'), '') <> '';

  return v_id;
end;
$$;

insert into public.univ (key, lang, text) values
  ('recipe.photo',              'hu', 'Fénykép'),
  ('recipe.photo_choose',       'hu', 'Kép kiválasztása'),
  ('recipe.photo_take',         'hu', 'Fényképezés'),
  ('recipe.photo_remove',       'hu', 'Kép eltávolítása'),
  ('recipe.photo_failed',       'hu', 'A képet nem sikerült beolvasni.'),
  ('recipe.photo_no_camera',    'hu', 'A fényképezéshez engedélyezd a kamerát a telefon beállításaiban.')
on conflict (key, lang) do update set text = excluded.text;
