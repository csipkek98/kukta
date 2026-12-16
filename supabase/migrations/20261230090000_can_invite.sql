-- Accounts that may use everything except inviting people (a test or demo user who
-- should not be able to spread the app). Like is_read_only, the flag lives on the
-- profile; users cannot change it (profiles only grants update on display_name,
-- default_cookbook_id and language). Set it with:
--   update public.profiles set can_invite = false where email = '<email>';

alter table public.profiles add column can_invite boolean not null default true;
comment on column public.profiles.can_invite is
  'false: this account cannot invite anyone (neither to a cookbook nor to register). Set by an admin only.';

create function public.can_invite() returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    (select p.can_invite from public.profiles p where p.user_id = (select auth.uid())),
    false
  );
$$;
revoke execute on function public.can_invite() from public, anon;
grant execute on function public.can_invite() to authenticated;

-- ANDed with "invites: owners create", so a cookbook owner without the right is still refused.
create policy "no invite accounts: no insert" on public.cookbook_invites
  as restrictive for insert to authenticated
  with check (public.can_invite());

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
    and public.can_invite()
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
