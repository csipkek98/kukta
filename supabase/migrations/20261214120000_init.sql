-- Kukta initial schema: cookbooks (shared, role based), recipes with structured
-- ingredients and side dishes, lookup tables, univ translations, RLS and RPCs.

create extension if not exists pg_trgm with schema extensions;

-------------------------------------------------------------------------------
-- Lookup tables
-------------------------------------------------------------------------------

create table public.course_types (
  id          smallint primary key,
  code        text not null unique,
  sort_order  smallint not null
);
comment on table public.course_types is 'Label: univ key course.<code>';

create table public.units (
  code        text primary key,
  sort_order  smallint not null
);
comment on table public.units is 'Label: univ key unit.<code>';

create table public.univ (
  key   text not null,
  lang  text not null,
  text  text not null,
  primary key (key, lang)
);
comment on table public.univ is 'Interface texts per language. Hungarian (hu) is the default.';

-------------------------------------------------------------------------------
-- Cookbooks and membership
-------------------------------------------------------------------------------

create table public.cookbooks (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) > 0),
  -- Information only; access is decided by cookbook_members.
  created_by  uuid references auth.users on delete set null,
  created_at  timestamptz not null default now()
);

create table public.cookbook_members (
  cookbook_id uuid not null references public.cookbooks on delete cascade,
  user_id     uuid not null references auth.users on delete cascade,
  role        text not null check (role in ('owner', 'editor', 'viewer')),
  created_at  timestamptz not null default now(),
  primary key (cookbook_id, user_id)
);
create index cookbook_members_user_idx on public.cookbook_members (user_id);

create table public.cookbook_invites (
  id          uuid primary key default gen_random_uuid(),
  cookbook_id uuid not null references public.cookbooks on delete cascade,
  email       text not null check (email = lower(trim(email)) and email like '%@%'),
  role        text not null check (role in ('editor', 'viewer')),
  invited_by  uuid references auth.users on delete set null,
  created_at  timestamptz not null default now(),
  accepted_at timestamptz,
  unique (cookbook_id, email)
);
create index cookbook_invites_email_idx on public.cookbook_invites (email) where accepted_at is null;

create table public.profiles (
  user_id             uuid primary key references auth.users on delete cascade,
  email               text,
  display_name        text,
  default_cookbook_id uuid references public.cookbooks on delete set null,
  language            text not null default 'hu',
  created_at          timestamptz not null default now()
);

-------------------------------------------------------------------------------
-- Recipes
-------------------------------------------------------------------------------

create table public.recipes (
  id             uuid primary key default gen_random_uuid(),
  cookbook_id    uuid not null references public.cookbooks on delete cascade,
  name           text not null check (length(trim(name)) > 0),
  description    text,
  instructions   text,
  is_fast        boolean not null default false,
  course_type_id smallint references public.course_types,
  side_dishes    text[] not null default '{}',
  servings       smallint check (servings is null or servings > 0),
  created_by     uuid default auth.uid() references auth.users on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
comment on column public.recipes.side_dishes is
  'What the dish is served with, e.g. {rizs}. Stored trimmed, lowercased, de-duplicated.';

create index recipes_cookbook_filter_idx on public.recipes (cookbook_id, is_fast, course_type_id);
create index recipes_cookbook_name_idx on public.recipes (cookbook_id, name);
create index recipes_side_dishes_idx on public.recipes using gin (side_dishes);
create index recipes_name_trgm_idx on public.recipes using gin (name extensions.gin_trgm_ops);
create index recipes_description_trgm_idx on public.recipes using gin (description extensions.gin_trgm_ops);

create table public.recipe_ingredients (
  id         uuid primary key default gen_random_uuid(),
  recipe_id  uuid not null references public.recipes on delete cascade,
  position   smallint not null,
  quantity   numeric check (quantity is null or quantity >= 0),
  unit_code  text references public.units on update cascade,
  name       text not null check (length(trim(name)) > 0),
  note       text,
  unique (recipe_id, position)
);

-------------------------------------------------------------------------------
-- Helper functions
-------------------------------------------------------------------------------

-- Security definer so policies can call it without recursing into cookbook_members RLS.
create function public.has_cookbook_role(
  p_cookbook_id uuid,
  p_roles text[] default array['owner', 'editor', 'viewer']
) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.cookbook_members m
    where m.cookbook_id = p_cookbook_id
      and m.user_id = (select auth.uid())
      and m.role = any (p_roles)
  );
$$;

create function public.shares_cookbook_with(p_user_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.cookbook_members mine
    join public.cookbook_members theirs on theirs.cookbook_id = mine.cookbook_id
    where mine.user_id = (select auth.uid()) and theirs.user_id = p_user_id
  );
$$;

-------------------------------------------------------------------------------
-- Triggers
-------------------------------------------------------------------------------

create function public.set_updated_at() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger recipes_set_updated_at
  before update on public.recipes
  for each row execute function public.set_updated_at();

create function public.normalize_side_dishes() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.side_dishes := coalesce(array(
    select distinct lower(trim(s))
    from unnest(new.side_dishes) as s
    where s is not null and trim(s) <> ''
    order by 1
  ), '{}');
  return new;
end;
$$;

create trigger recipes_normalize_side_dishes
  before insert or update of side_dishes on public.recipes
  for each row execute function public.normalize_side_dishes();

-- The creator of a cookbook becomes its owner.
create function public.add_cookbook_owner() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.created_by is not null then
    insert into public.cookbook_members (cookbook_id, user_id, role)
    values (new.id, new.created_by, 'owner')
    on conflict do nothing;
  end if;
  return new;
end;
$$;

create trigger cookbooks_add_owner
  after insert on public.cookbooks
  for each row execute function public.add_cookbook_owner();

-- A cookbook must keep at least one owner, unless the cookbook or the user is being deleted.
create function public.protect_last_owner() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if old.role = 'owner'
     and (tg_op = 'DELETE' or new.role <> 'owner')
     and exists (select 1 from public.cookbooks c where c.id = old.cookbook_id)
     and exists (select 1 from auth.users u where u.id = old.user_id)
     and not exists (
       select 1 from public.cookbook_members m
       where m.cookbook_id = old.cookbook_id and m.role = 'owner' and m.user_id <> old.user_id
     )
  then
    raise exception 'A cookbook must keep at least one owner' using errcode = 'P0001';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger cookbook_members_protect_last_owner
  before update or delete on public.cookbook_members
  for each row execute function public.protect_last_owner();

-- Leaving a cookbook clears it as the user's default.
create function public.clear_default_cookbook() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.profiles
  set default_cookbook_id = null
  where user_id = old.user_id and default_cookbook_id = old.cookbook_id;
  return old;
end;
$$;

create trigger cookbook_members_clear_default
  after delete on public.cookbook_members
  for each row execute function public.clear_default_cookbook();

-- New user: profile + a first cookbook, set as default.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_cookbook_id uuid;
begin
  insert into public.profiles (user_id, email, display_name)
  values (new.id, lower(new.email), split_part(coalesce(new.email, ''), '@', 1));

  insert into public.cookbooks (name, created_by)
  values ('Saját receptek', new.id)
  returning id into v_cookbook_id;

  update public.profiles set default_cookbook_id = v_cookbook_id where user_id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-------------------------------------------------------------------------------
-- Row Level Security
-------------------------------------------------------------------------------

alter table public.course_types       enable row level security;
alter table public.units              enable row level security;
alter table public.univ               enable row level security;
alter table public.cookbooks          enable row level security;
alter table public.cookbook_members   enable row level security;
alter table public.cookbook_invites   enable row level security;
alter table public.profiles           enable row level security;
alter table public.recipes            enable row level security;
alter table public.recipe_ingredients enable row level security;

-- Lookups and texts: readable by everyone (the login screen needs univ too).
create policy "course_types readable" on public.course_types for select to anon, authenticated using (true);
create policy "units readable"        on public.units        for select to anon, authenticated using (true);
create policy "univ readable"         on public.univ         for select to anon, authenticated using (true);

-- Cookbooks: members read, owners rename/delete. Creation goes through create_cookbook().
create policy "cookbooks: members read" on public.cookbooks
  for select to authenticated using (public.has_cookbook_role(id));
create policy "cookbooks: owners update" on public.cookbooks
  for update to authenticated
  using (public.has_cookbook_role(id, array['owner']))
  with check (public.has_cookbook_role(id, array['owner']));
create policy "cookbooks: owners delete" on public.cookbooks
  for delete to authenticated using (public.has_cookbook_role(id, array['owner']));

-- Members: members see each other; owners manage; anyone may leave.
create policy "members: members read" on public.cookbook_members
  for select to authenticated using (public.has_cookbook_role(cookbook_id));
create policy "members: owners update" on public.cookbook_members
  for update to authenticated
  using (public.has_cookbook_role(cookbook_id, array['owner']))
  with check (public.has_cookbook_role(cookbook_id, array['owner']));
create policy "members: owners remove or self leave" on public.cookbook_members
  for delete to authenticated
  using (user_id = (select auth.uid()) or public.has_cookbook_role(cookbook_id, array['owner']));

-- Invites: owners manage; the invited email can see and decline. Accepting uses accept_invite().
create policy "invites: owners or invitee read" on public.cookbook_invites
  for select to authenticated
  using (
    public.has_cookbook_role(cookbook_id, array['owner'])
    or email = lower((select auth.jwt() ->> 'email'))
  );
create policy "invites: owners create" on public.cookbook_invites
  for insert to authenticated
  with check (
    public.has_cookbook_role(cookbook_id, array['owner'])
    and invited_by = (select auth.uid())
    and accepted_at is null
  );
create policy "invites: owners or invitee delete" on public.cookbook_invites
  for delete to authenticated
  using (
    public.has_cookbook_role(cookbook_id, array['owner'])
    or email = lower((select auth.jwt() ->> 'email'))
  );

-- Profiles: own row, plus people you share a cookbook with (for member lists).
create policy "profiles: self or co-members read" on public.profiles
  for select to authenticated
  using (user_id = (select auth.uid()) or public.shares_cookbook_with(user_id));
create policy "profiles: self update" on public.profiles
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (default_cookbook_id is null or public.has_cookbook_role(default_cookbook_id))
  );

-- Recipes and ingredients: members read, owners and editors write.
create policy "recipes: members read" on public.recipes
  for select to authenticated using (public.has_cookbook_role(cookbook_id));
create policy "recipes: editors insert" on public.recipes
  for insert to authenticated
  with check (public.has_cookbook_role(cookbook_id, array['owner', 'editor']));
create policy "recipes: editors update" on public.recipes
  for update to authenticated
  using (public.has_cookbook_role(cookbook_id, array['owner', 'editor']))
  with check (public.has_cookbook_role(cookbook_id, array['owner', 'editor']));
create policy "recipes: editors delete" on public.recipes
  for delete to authenticated
  using (public.has_cookbook_role(cookbook_id, array['owner', 'editor']));

create policy "ingredients: members read" on public.recipe_ingredients
  for select to authenticated
  using (exists (
    select 1 from public.recipes r
    where r.id = recipe_id and public.has_cookbook_role(r.cookbook_id)
  ));
create policy "ingredients: editors write" on public.recipe_ingredients
  for all to authenticated
  using (exists (
    select 1 from public.recipes r
    where r.id = recipe_id and public.has_cookbook_role(r.cookbook_id, array['owner', 'editor'])
  ))
  with check (exists (
    select 1 from public.recipes r
    where r.id = recipe_id and public.has_cookbook_role(r.cookbook_id, array['owner', 'editor'])
  ));

-------------------------------------------------------------------------------
-- Grants (explicit, so the Data API exposure does not depend on project defaults)
-------------------------------------------------------------------------------

revoke all on all tables in schema public from anon, authenticated;

grant select on public.course_types, public.units, public.univ to anon, authenticated;
grant select, update, delete on public.cookbooks to authenticated;
grant select, update, delete on public.cookbook_members to authenticated;
grant select, insert, delete on public.cookbook_invites to authenticated;
grant select, insert, update, delete on public.recipes, public.recipe_ingredients to authenticated;
grant select on public.profiles to authenticated;
grant update (display_name, default_cookbook_id, language) on public.profiles to authenticated;

-------------------------------------------------------------------------------
-- RPC functions
-------------------------------------------------------------------------------

-- Create a cookbook; the trigger makes the caller its owner.
create function public.create_cookbook(p_name text) returns public.cookbooks
language plpgsql security definer set search_path = ''
as $$
declare
  v_row public.cookbooks;
begin
  if (select auth.uid()) is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  insert into public.cookbooks (name, created_by)
  values (trim(p_name), (select auth.uid()))
  returning * into v_row;
  return v_row;
end;
$$;

-- Accept an invite addressed to the caller's email; returns the cookbook id.
create function public.accept_invite(p_invite_id uuid) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_invite public.cookbook_invites;
begin
  select * into v_invite
  from public.cookbook_invites i
  where i.id = p_invite_id
    and i.accepted_at is null
    and i.email = lower((select auth.jwt() ->> 'email'))
  for update;

  if not found then
    raise exception 'Invite not found' using errcode = 'P0002';
  end if;

  insert into public.cookbook_members (cookbook_id, user_id, role)
  values (v_invite.cookbook_id, (select auth.uid()), v_invite.role)
  on conflict (cookbook_id, user_id) do nothing;

  update public.cookbook_invites set accepted_at = now() where id = v_invite.id;
  return v_invite.cookbook_id;
end;
$$;

-- Insert or update a recipe and replace its ingredients in one transaction.
-- p_recipe: {id?, cookbook_id, name, description, instructions, is_fast, course_type_id, side_dishes[], servings}
-- p_ingredients: [{quantity, unit_code, name, note}, ...] in display order
create function public.save_recipe(p_recipe jsonb, p_ingredients jsonb default '[]')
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
      (cookbook_id, name, description, instructions, is_fast, course_type_id, side_dishes, servings)
    values (
      (p_recipe ->> 'cookbook_id')::uuid,
      trim(p_recipe ->> 'name'),
      nullif(trim(p_recipe ->> 'description'), ''),
      nullif(trim(p_recipe ->> 'instructions'), ''),
      coalesce((p_recipe ->> 'is_fast')::boolean, false),
      (p_recipe ->> 'course_type_id')::smallint,
      v_side_dishes,
      (p_recipe ->> 'servings')::smallint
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
      servings       = (p_recipe ->> 'servings')::smallint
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

-- Random menu: p_speed is 'fast', 'slow' or null (any).
create function public.generate_menu(p_cookbook_id uuid, p_count int, p_speed text default null)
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
    order by random()
    limit greatest(least(coalesce(p_count, 0), 50), 0);
end;
$$;

-- One random recipe with its ingredients (as JSON), or null when nothing matches.
create function public.random_recipe(
  p_cookbook_id uuid,
  p_is_fast boolean default null,
  p_course_type_id int default null,
  p_side_dish text default null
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
  order by random()
  limit 1;
$$;

-- Distinct side dishes used in a cookbook, for the random-recipe filter.
create function public.side_dish_options(p_cookbook_id uuid) returns setof text
language sql stable set search_path = ''
as $$
  select distinct s
  from public.recipes r, unnest(r.side_dishes) as s
  where r.cookbook_id = p_cookbook_id
  order by 1;
$$;

-- Only signed-in users call the RPCs.
revoke execute on function
  public.create_cookbook(text),
  public.accept_invite(uuid),
  public.save_recipe(jsonb, jsonb),
  public.generate_menu(uuid, int, text),
  public.random_recipe(uuid, boolean, int, text),
  public.side_dish_options(uuid)
from public, anon;
grant execute on function
  public.create_cookbook(text),
  public.accept_invite(uuid),
  public.save_recipe(jsonb, jsonb),
  public.generate_menu(uuid, int, text),
  public.random_recipe(uuid, boolean, int, text),
  public.side_dish_options(uuid)
to authenticated;
