-- Editing a recipe updates its copy in every cart that holds it. A cart line whose
-- ingredient changed (or is new) comes back unticked; untouched lines keep their tick.

-- Runs with the owner's rights: the editor may not be the owner of the carts.
-- It only copies the recipe's current state, so calling it again changes nothing.
create function public.sync_cart_recipe(p_recipe_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.cart_recipes c
  set name = r.name
  from public.recipes r
  where r.id = p_recipe_id and c.recipe_id = r.id and c.name is distinct from r.name;

  create temporary table pg_temp.cart_old on commit drop as
  select i.cart_recipe_id, i.name, i.quantity, i.unit_code, i.note,
         row_number() over (
           partition by i.cart_recipe_id, i.name, i.quantity, i.unit_code, i.note
           order by i.position
         ) as nth
  from public.cart_items i
  join public.cart_recipes c on c.id = i.cart_recipe_id
  where c.recipe_id = p_recipe_id and i.checked;

  delete from public.cart_items i
  using public.cart_recipes c
  where c.id = i.cart_recipe_id and c.recipe_id = p_recipe_id;

  insert into public.cart_items (cart_recipe_id, position, quantity, unit_code, name, note, checked)
  select c.id, n.position, n.quantity, n.unit_code, n.name, n.note, o.nth is not null
  from public.cart_recipes c
  cross join lateral (
    select i.*, row_number() over (
      partition by i.name, i.quantity, i.unit_code, i.note order by i.position
    ) as nth
    from public.recipe_ingredients i
    where i.recipe_id = p_recipe_id
  ) n
  left join pg_temp.cart_old o
    on o.cart_recipe_id = c.id
   and o.name = n.name
   and o.quantity is not distinct from n.quantity
   and o.unit_code is not distinct from n.unit_code
   and o.note is not distinct from n.note
   and o.nth = n.nth
  where c.recipe_id = p_recipe_id;

  drop table pg_temp.cart_old;
end;
$$;

revoke execute on function public.sync_cart_recipe(uuid) from public, anon;
grant execute on function public.sync_cart_recipe(uuid) to authenticated;

-- save_recipe: after rewriting the ingredients of an existing recipe, refresh the carts.
create or replace function public.save_recipe(p_recipe jsonb, p_ingredients jsonb default '[]')
returns uuid
language plpgsql set search_path = ''
as $$
declare
  v_id uuid := nullif(p_recipe ->> 'id', '')::uuid;
  v_is_update boolean := v_id is not null;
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

  if v_is_update then
    perform public.sync_cart_recipe(v_id);
  end if;

  return v_id;
end;
$$;
