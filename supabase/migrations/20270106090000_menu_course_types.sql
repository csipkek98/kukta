-- Menu generator: optionally limit the menu to some course types (null or empty = any).
drop function public.generate_menu(uuid, int, text);

create function public.generate_menu(
  p_cookbook_id uuid,
  p_count int,
  p_speed text default null,
  p_course_type_ids int[] default null
)
returns setof public.recipes
language plpgsql stable set search_path = ''
as $$
begin
  if p_speed is not null and p_speed not in ('fast', 'slow') then
    raise exception 'p_speed must be fast, slow or null' using errcode = '22023';
  end if;
  return query
    select r.*
    from public.recipes r
    where r.cookbook_id = p_cookbook_id
      and (p_speed is null or r.is_fast = (p_speed = 'fast'))
      and (coalesce(cardinality(p_course_type_ids), 0) = 0 or r.course_type_id = any (p_course_type_ids))
    order by random()
    limit greatest(least(coalesce(p_count, 0), 50), 0);
end;
$$;

revoke execute on function public.generate_menu(uuid, int, text, int[]) from public, anon;
grant execute on function public.generate_menu(uuid, int, text, int[]) to authenticated;
