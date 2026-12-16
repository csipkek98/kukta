-- Admin accounts: an admin can see every account and change its permissions
-- (is_read_only, can_invite, is_admin) from the app's admin screen.
-- The flag lives on the profile; users cannot change it (profiles only grants update on
-- display_name, default_cookbook_id and language). Make the first admin with
-- supabase/dev/make-admin.sql or:
--   update public.profiles set is_admin = true where email = '<email>';

alter table public.profiles add column is_admin boolean not null default false;
comment on column public.profiles.is_admin is
  'true: this account may list all accounts and change their permissions. Set by an admin or by the database owner only.';

create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    (select p.is_admin from public.profiles p where p.user_id = (select auth.uid())),
    false
  );
$$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Every account with its permissions. Admins only.
create function public.admin_list_users()
returns table (
  user_id uuid,
  email text,
  display_name text,
  is_read_only boolean,
  can_invite boolean,
  is_admin boolean,
  created_at timestamptz
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  return query
    select p.user_id, p.email, p.display_name, p.is_read_only, p.can_invite, p.is_admin, p.created_at
    from public.profiles p
    order by lower(coalesce(p.display_name, p.email)), p.email;
end;
$$;
revoke execute on function public.admin_list_users() from public, anon;
grant execute on function public.admin_list_users() to authenticated;

-- Changes the permissions of one account. Admins only. An admin cannot take their own
-- admin right away (so the last admin cannot lock everybody out).
create function public.admin_set_permissions(
  p_user_id uuid,
  p_is_read_only boolean,
  p_can_invite boolean,
  p_is_admin boolean
) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  if p_user_id = (select auth.uid()) and not p_is_admin then
    raise exception 'You cannot remove your own admin right' using errcode = '42501';
  end if;
  update public.profiles
  set is_read_only = p_is_read_only, can_invite = p_can_invite, is_admin = p_is_admin
  where user_id = p_user_id;
  if not found then
    raise exception 'No such account' using errcode = 'P0002';
  end if;
end;
$$;
revoke execute on function public.admin_set_permissions(uuid, boolean, boolean, boolean) from public, anon;
grant execute on function public.admin_set_permissions(uuid, boolean, boolean, boolean) to authenticated;

insert into public.univ (key, lang, text) values
  ('admin.title',          'hu', 'Felhasználók kezelése'),
  ('admin.entry',          'hu', 'Felhasználók és jogosultságok'),
  ('admin.read_only',      'hu', 'Csak olvashat'),
  ('admin.can_invite',     'hu', 'Meghívhat másokat'),
  ('admin.is_admin',       'hu', 'Adminisztrátor'),
  ('admin.you',            'hu', 'Te'),
  ('admin.own_admin_lock', 'hu', 'A saját adminisztrátori jogodat nem veheted el.'),
  ('admin.no_users',       'hu', 'Nincs felhasználó.'),
  ('admin.search',         'hu', 'Keresés név vagy e-mail cím alapján'),
  ('admin.choose_user',    'hu', 'Válassz felhasználót'),
  ('admin.saved',          'hu', 'Mentve')
on conflict (key, lang) do update set text = excluded.text;
