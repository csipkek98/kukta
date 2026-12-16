-- New accounts cannot invite by default; an admin grants it per account:
--   update public.profiles set can_invite = true where email = '<email>';
-- Existing accounts keep their current value.

alter table public.profiles alter column can_invite set default false;
