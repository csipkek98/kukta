-- Cookbook owners pick the person to invite from a list of registered users.

-- Users who can be invited to a cookbook: everyone with an account who is not a
-- member and has no open invite. Empty unless the caller owns the cookbook.
-- Security definer: profiles RLS only shows people you already share with.
create function public.invitable_users(p_cookbook_id uuid)
returns table (
  user_id uuid,
  email text,
  display_name text
)
language sql stable security definer set search_path = ''
as $$
  select p.user_id, p.email, p.display_name
  from public.profiles p
  where public.has_cookbook_role(p_cookbook_id, array['owner'])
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

revoke execute on function public.invitable_users(uuid) from public, anon;
grant execute on function public.invitable_users(uuid) to authenticated;

insert into public.univ (key, lang, text) values
  ('cookbook.user_invited',   'hu', 'Meghívva: {name}'),
  ('cookbook.search_user',    'hu', 'Keresés név vagy e-mail cím alapján'),
  ('cookbook.no_users',       'hu', 'Nincs meghívható felhasználó.'),
  ('cookbook.no_user_match',  'hu', 'Nincs találat.'),
  ('cookbook.more_users',     'hu', 'Még {count} felhasználó. Szűkítsd a listát kereséssel.'),
  ('cookbook.invite_hint',    'hu', 'A meghívást a Beállítások oldalon fogadhatja el. Akinek még nincs fiókja, azt előbb a Beállításokban hívd meg a Kuktába.')
on conflict (key, lang) do update set text = excluded.text;
