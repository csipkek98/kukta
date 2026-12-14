-- Phase 4: cookbook sharing helpers and settings texts.

-- Allow inviting the same email again after an earlier invite was accepted
-- (e.g. the person left and is invited back). Only one open invite per email.
alter table public.cookbook_invites drop constraint cookbook_invites_cookbook_id_email_key;
create unique index cookbook_invites_open_unique
  on public.cookbook_invites (cookbook_id, email)
  where accepted_at is null;

-- Open invites addressed to the caller, with the cookbook name and inviter.
-- Security definer: the invitee is not a member yet, so RLS hides the cookbook.
create function public.my_pending_invites()
returns table (
  id uuid,
  cookbook_id uuid,
  cookbook_name text,
  role text,
  invited_by_email text,
  created_at timestamptz
)
language sql stable security definer set search_path = ''
as $$
  select i.id, i.cookbook_id, c.name, i.role, p.email, i.created_at
  from public.cookbook_invites i
  join public.cookbooks c on c.id = i.cookbook_id
  left join public.profiles p on p.user_id = i.invited_by
  where i.accepted_at is null
    and i.email = lower((select auth.jwt() ->> 'email'))
  order by i.created_at;
$$;

revoke execute on function public.my_pending_invites() from public, anon;
grant execute on function public.my_pending_invites() to authenticated;

insert into public.univ (key, lang, text) values
  ('settings.account',              'hu', 'Fiók'),
  ('settings.choose_default',       'hu', 'Alapértelmezett szakácskönyv kiválasztása'),
  ('settings.invites',              'hu', 'Meghívások'),
  ('settings.invite_from',          'hu', '{name} meghívott ide: {cookbook}'),
  ('settings.invite_role',          'hu', 'Szerepkör: {role}'),
  ('settings.accept',               'hu', 'Elfogadás'),
  ('settings.decline',              'hu', 'Elutasítás'),
  ('settings.new_cookbook',         'hu', 'Új szakácskönyv'),
  ('settings.cookbook_name',        'hu', 'Szakácskönyv neve'),
  ('settings.name_required',        'hu', 'Add meg a nevet.'),
  ('settings.saved',                'hu', 'Mentve.'),

  ('cookbook.title',                'hu', 'Szakácskönyv'),
  ('cookbook.rename',               'hu', 'Átnevezés'),
  ('cookbook.members',              'hu', 'Tagok'),
  ('cookbook.you',                  'hu', '(te)'),
  ('cookbook.change_role',          'hu', 'Szerepkör módosítása'),
  ('cookbook.remove_member',        'hu', 'Eltávolítás a szakácskönyvből'),
  ('cookbook.remove_member_confirm','hu', 'Biztosan eltávolítod őt: {name}?'),
  ('cookbook.invite',               'hu', 'Meghívás'),
  ('cookbook.invite_email',         'hu', 'Meghívott e-mail címe'),
  ('cookbook.invite_sent',          'hu', 'Meghívó elküldve: {email}'),
  ('cookbook.invite_hint',          'hu', 'A meghívott a saját fiókjával belépve, a Beállítások oldalon fogadhatja el.'),
  ('cookbook.pending_invites',      'hu', 'Függő meghívások'),
  ('cookbook.cancel_invite',        'hu', 'Meghívás visszavonása'),
  ('cookbook.email_invalid',        'hu', 'Érvénytelen e-mail cím.'),
  ('cookbook.already_invited',      'hu', 'Ez a cím már meg van hívva.'),
  ('cookbook.already_member',       'hu', 'Ő már tagja a szakácskönyvnek.'),
  ('cookbook.cannot_invite_self',   'hu', 'Saját magadat nem hívhatod meg.'),
  ('cookbook.leave',                'hu', 'Kilépés a szakácskönyvből'),
  ('cookbook.leave_confirm',        'hu', 'Biztosan kilépsz ebből a szakácskönyvből? Utána nem látod a receptjeit.'),
  ('cookbook.delete',               'hu', 'Szakácskönyv törlése'),
  ('cookbook.delete_confirm',       'hu', 'A szakácskönyv és mind a(z) {count} receptje véglegesen törlődik. Biztosan folytatod?'),
  ('cookbook.last_owner',           'hu', 'A szakácskönyvnek legalább egy tulajdonosa kell legyen.'),
  ('cookbook.not_found',            'hu', 'A szakácskönyv nem található.'),
  ('cookbook.recipe_count',         'hu', '{count} recept'),

  ('role.owner',                    'hu', 'Tulajdonos'),
  ('role.editor',                   'hu', 'Szerkesztő'),
  ('role.viewer',                   'hu', 'Olvasó'),

  ('language.hu',                   'hu', 'Magyar'),
  ('language.en',                   'hu', 'English')
on conflict (key, lang) do update set text = excluded.text;
