-- Turns an existing account into a read-only one (a test / demo user).
-- The account is created first in Supabase (Authentication -> Users -> Add user,
-- auto-confirm), then:
--
--   node scripts/run-sql.mjs supabase/dev/make-read-only.sql <email> cookbook=<cookbook name>
--
-- What it does:
--   * sets profiles.is_read_only, so every write is refused by the database;
--   * removes the empty "own" cookbook the sign-up created for the account;
--   * adds the account as a viewer to the cookbook named by :cookbook (optional;
--     without it the account sees nothing until someone shares a cookbook with it).
-- Undo with:  update public.profiles set is_read_only = false where email = '<email>';

\set ON_ERROR_STOP on
\if :{?cookbook}
\else
\set cookbook ''
\endif

begin;

-- psql variables are not substituted inside $$ blocks, so hand them over as settings.
select set_config('kukta.email', :'email', true), set_config('kukta.cookbook', :'cookbook', true);

do $$
declare
  v_email    text := lower(trim(current_setting('kukta.email')));
  v_book     text := trim(current_setting('kukta.cookbook'));
  v_user     uuid;
  v_book_id  uuid;
begin
  select user_id into v_user from public.profiles where email = v_email;
  if v_user is null then
    raise exception 'No account with the e-mail %', v_email;
  end if;

  update public.profiles set is_read_only = true where user_id = v_user;

  -- Own cookbooks with no recipes and no other member go away (the profile default clears itself).
  delete from public.cookbooks c
  where exists (select 1 from public.cookbook_members m where m.cookbook_id = c.id and m.user_id = v_user)
    and not exists (select 1 from public.cookbook_members m where m.cookbook_id = c.id and m.user_id <> v_user)
    and not exists (select 1 from public.recipes r where r.cookbook_id = c.id);

  if v_book <> '' then
    select id into v_book_id from public.cookbooks where name = v_book;
    if v_book_id is null then
      raise exception 'No cookbook named %', v_book;
    end if;
    -- Always viewer, even if the account already was an editor or owner there.
    insert into public.cookbook_members (cookbook_id, user_id, role)
    values (v_book_id, v_user, 'viewer')
    on conflict (cookbook_id, user_id) do update set role = 'viewer';
  end if;

  update public.profiles
  set default_cookbook_id = coalesce(
    default_cookbook_id,
    (select m.cookbook_id from public.cookbook_members m where m.user_id = v_user order by m.created_at limit 1)
  )
  where user_id = v_user;

  raise notice 'Read-only: % (viewer in %)', v_email, coalesce(nullif(v_book, ''), 'no cookbook');
end $$;

commit;
