-- Makes an existing account an admin (it then sees "Users and permissions" in Settings).
--
--   node scripts/run-sql.mjs supabase/dev/make-admin.sql <email>
--
-- The other flags stay as they are; give the account can_invite too if it should
-- invite people itself. Undo with:
--   update public.profiles set is_admin = false where email = '<email>';

\set ON_ERROR_STOP on

begin;

-- psql variables are not substituted inside $$ blocks, so hand the e-mail over as a
-- setting (it lasts only for this transaction, hence the begin/commit).
select set_config('kukta.email', :'email', true);

do $$
declare
  v_email text := lower(trim(current_setting('kukta.email')));
begin
  update public.profiles set is_admin = true where email = v_email;
  if not found then
    raise exception 'No account with the e-mail %', v_email;
  end if;
  raise notice 'Admin: %', v_email;
end $$;

commit;
