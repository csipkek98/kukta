-- Recipes imported from a web page (functions/import-recipe) are marked, so they can be
-- told apart from the household's own recipes and filtered on.

alter table public.recipes add column is_imported boolean not null default false;
comment on column public.recipes.is_imported is
  'True for a recipe read from a web page; the link to the original opens its description.';

-- save_recipe also stores is_imported. A payload without the key leaves it unchanged.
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
      (cookbook_id, name, description, instructions, is_fast, course_type_id, side_dishes, servings, image_path, is_imported)
    values (
      (p_recipe ->> 'cookbook_id')::uuid,
      trim(p_recipe ->> 'name'),
      nullif(trim(p_recipe ->> 'description'), ''),
      nullif(trim(p_recipe ->> 'instructions'), ''),
      coalesce((p_recipe ->> 'is_fast')::boolean, false),
      (p_recipe ->> 'course_type_id')::smallint,
      v_side_dishes,
      (p_recipe ->> 'servings')::smallint,
      p_recipe ->> 'image_path',
      coalesce((p_recipe ->> 'is_imported')::boolean, false)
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
      image_path     = case when p_recipe ? 'image_path' then p_recipe ->> 'image_path' else image_path end,
      is_imported    = case when p_recipe ? 'is_imported' then coalesce((p_recipe ->> 'is_imported')::boolean, false) else is_imported end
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

-- random_recipe can be limited to imported (true) or own (false) recipes.
drop function public.random_recipe(uuid, boolean, int, text, uuid[]);

create function public.random_recipe(
  p_cookbook_id uuid,
  p_is_fast boolean default null,
  p_course_type_id int default null,
  p_side_dish text default null,
  p_exclude uuid[] default '{}',
  p_imported boolean default null
) returns jsonb
language sql stable set search_path = ''
as $$
  select to_jsonb(r) || jsonb_build_object(
    'ingredients',
    coalesce((
      select jsonb_agg(to_jsonb(i) order by i.position)
      from public.recipe_ingredients i
      where i.recipe_id = r.id
    ), '[]'::jsonb)
  )
  from public.recipes r
  where r.cookbook_id = p_cookbook_id
    and (p_is_fast is null or r.is_fast = p_is_fast)
    and (p_course_type_id is null or r.course_type_id = p_course_type_id)
    and (nullif(trim(p_side_dish), '') is null or r.side_dishes @> array[lower(trim(p_side_dish))])
    and (p_imported is null or r.is_imported = p_imported)
    and r.id <> all (coalesce(p_exclude, '{}'))
  order by random()
  limit 1;
$$;

revoke execute on function public.random_recipe(uuid, boolean, int, text, uuid[], boolean) from public, anon;
grant execute on function public.random_recipe(uuid, boolean, int, text, uuid[], boolean) to authenticated;

insert into public.univ (key, lang, text) values
  ('recipe.imported',            'hu', 'Importált'),
  ('recipe.source',              'hu', 'Forrás'),
  ('recipe.source_any',          'hu', 'Mind'),
  ('recipe.source_own',          'hu', 'Saját'),
  ('recipe.source_imported',     'hu', 'Importált'),
  ('recipe.import_title',        'hu', 'Importálás linkről'),
  ('recipe.import_hint',         'hu', 'Illeszd be egy recept linkjét (jelenleg: nosalty.hu), és kitöltöm az űrlapot.'),
  ('recipe.import_url',          'hu', 'Recept linkje'),
  ('recipe.import_button',       'hu', 'Importálás'),
  ('recipe.import_unsupported',  'hu', 'Ez az oldal nem támogatott. Jelenleg csak a nosalty.hu receptjei importálhatók.'),
  ('recipe.import_no_recipe',    'hu', 'Ezen az oldalon nem találtam receptet.'),
  ('recipe.import_failed',       'hu', 'Nem sikerült importálni. Próbáld újra később.'),
  ('recipe.import_done',         'hu', 'A recept betöltve. Nézd át, és mentsd el.')
on conflict (key, lang) do update set text = excluded.text;
