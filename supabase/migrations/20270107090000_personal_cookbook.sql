-- Every user's first cookbook (created at signup) is their private one:
-- nobody can be invited to it, the owner cannot leave or delete it.

alter table public.cookbooks add column is_personal boolean not null default false;

-- Backfill: the earliest cookbook each user created is their personal one.
update public.cookbooks c
set is_personal = true
from (
  select distinct on (created_by) id
  from public.cookbooks
  where created_by is not null
  order by created_by, created_at, id
) first_books
where c.id = first_books.id;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_cookbook_id uuid;
begin
  insert into public.profiles (user_id, email, display_name)
  values (new.id, lower(new.email), split_part(coalesce(new.email, ''), '@', 1));

  insert into public.cookbooks (name, created_by, is_personal)
  values ('Saját receptek', new.id, true)
  returning id into v_cookbook_id;

  update public.profiles set default_cookbook_id = v_cookbook_id where user_id = new.id;
  return new;
end;
$$;

-- No invites into a personal cookbook.
drop policy "invites: owners create" on public.cookbook_invites;
create policy "invites: owners create" on public.cookbook_invites
  for insert to authenticated
  with check (
    public.has_cookbook_role(cookbook_id, array['owner'])
    and invited_by = (select auth.uid())
    and accepted_at is null
    and not exists (select 1 from public.cookbooks c where c.id = cookbook_id and c.is_personal)
  );

-- No leaving / removing members of a personal cookbook.
drop policy "members: owners remove or self leave" on public.cookbook_members;
create policy "members: owners remove or self leave" on public.cookbook_members
  for delete to authenticated
  using (
    (user_id = (select auth.uid()) or public.has_cookbook_role(cookbook_id, array['owner']))
    and not exists (select 1 from public.cookbooks c where c.id = cookbook_id and c.is_personal)
  );

-- Personal cookbooks cannot be deleted.
drop policy "cookbooks: owners delete" on public.cookbooks;
create policy "cookbooks: owners delete" on public.cookbooks
  for delete to authenticated
  using (public.has_cookbook_role(id, array['owner']) and not is_personal);

insert into public.univ (key, lang, text) values
  ('cookbook.set_default',  'hu', 'Beállítás alapértelmezettnek'),
  ('cookbook.is_default',   'hu', 'Ez az alapértelmezett szakácskönyved'),
  ('cookbook.personal',     'hu', 'Privát szakácskönyv')
on conflict (key, lang) do update set text = excluded.text;
