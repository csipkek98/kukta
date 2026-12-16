-- Read-only accounts (e.g. a test or demo user): they see what their cookbook
-- memberships allow, but cannot change or create anything and cannot invite anyone.
-- The flag lives on the profile; the app's users cannot change it (profiles only
-- grants update on display_name, default_cookbook_id and language). Set it with
-- supabase/dev/make-read-only.sql.

alter table public.profiles add column is_read_only boolean not null default false;
comment on column public.profiles.is_read_only is
  'Read-only account: every write is refused by RLS and the RPCs. Set by an admin only.';

-- Security definer: the policies below run it for every write, and it must not depend on profiles RLS.
create function public.is_read_only() returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    (select p.is_read_only from public.profiles p where p.user_id = (select auth.uid())),
    false
  );
$$;
revoke execute on function public.is_read_only() from public, anon;
grant execute on function public.is_read_only() to authenticated;

-------------------------------------------------------------------------------
-- Restrictive policies: ANDed with the existing ones, so a read-only account is
-- refused whatever the permissive policies (cookbook role, ownership) allow.
-------------------------------------------------------------------------------

do $$
declare
  t record;
  op text;
begin
  for t in
    select * from (values
      ('public',  'cookbooks',          array['update', 'delete']),
      ('public',  'cookbook_members',   array['update', 'delete']),
      ('public',  'cookbook_invites',   array['insert', 'delete']),
      ('public',  'recipes',            array['insert', 'update', 'delete']),
      ('public',  'recipe_ingredients', array['insert', 'update', 'delete']),
      ('public',  'profiles',           array['update']),
      ('public',  'cart_recipes',       array['insert', 'update', 'delete']),
      ('public',  'cart_items',         array['insert', 'update', 'delete']),
      ('storage', 'objects',            array['insert', 'update', 'delete'])
    ) as v(schema_name, table_name, ops)
  loop
    foreach op in array t.ops loop
      execute format(
        'create policy %I on %I.%I as restrictive for %s to authenticated %s',
        'read-only accounts: no ' || op,
        t.schema_name, t.table_name, op,
        case op
          when 'insert' then 'with check (not public.is_read_only())'
          when 'update' then 'using (not public.is_read_only()) with check (not public.is_read_only())'
          else 'using (not public.is_read_only())'
        end
      );
    end loop;
  end loop;
end $$;

-------------------------------------------------------------------------------
-- Security definer functions bypass RLS, so they check the flag themselves.
-------------------------------------------------------------------------------

create or replace function public.create_cookbook(p_name text) returns public.cookbooks
language plpgsql security definer set search_path = ''
as $$
declare
  v_row public.cookbooks;
begin
  if (select auth.uid()) is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if public.is_read_only() then
    raise exception 'Read-only account' using errcode = '42501';
  end if;
  insert into public.cookbooks (name, created_by)
  values (trim(p_name), (select auth.uid()))
  returning * into v_row;
  return v_row;
end;
$$;

create or replace function public.accept_invite(p_invite_id uuid) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_invite public.cookbook_invites;
begin
  if public.is_read_only() then
    raise exception 'Read-only account' using errcode = '42501';
  end if;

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

-- The list of registered users is only for people who can actually invite.
create or replace function public.invitable_users(p_cookbook_id uuid)
returns table (
  user_id uuid,
  email text,
  display_name text
)
language sql stable security definer set search_path = ''
as $$
  select p.user_id, p.email, p.display_name
  from public.profiles p
  where not public.is_read_only()
    and public.has_cookbook_role(p_cookbook_id, array['owner'])
    and p.email is not null
    and not exists (
      select 1 from public.cookbook_members m
      where m.cookbook_id = p_cookbook_id and m.user_id = p.user_id
    )
    and not exists (
      select 1 from public.cookbook_invites i
      where i.cookbook_id = p_cookbook_id and i.email = p.email and i.accepted_at is null
    )
  order by lower(coalesce(p.display_name, p.email)), p.email;
$$;
