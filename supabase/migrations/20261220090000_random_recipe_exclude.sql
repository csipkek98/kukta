-- random_recipe can skip recipes that were already shown ("Másikat!").
drop function public.random_recipe(uuid, boolean, int, text);

-- One random recipe with its ingredients (as JSON), or null when nothing matches.
create function public.random_recipe(
  p_cookbook_id uuid,
  p_is_fast boolean default null,
  p_course_type_id int default null,
  p_side_dish text default null,
  p_exclude uuid[] default '{}'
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
    and r.id <> all (coalesce(p_exclude, '{}'))
  order by random()
  limit 1;
$$;

revoke execute on function public.random_recipe(uuid, boolean, int, text, uuid[]) from public, anon;
grant execute on function public.random_recipe(uuid, boolean, int, text, uuid[]) to authenticated;
