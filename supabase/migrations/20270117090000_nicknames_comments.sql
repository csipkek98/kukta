-- Nicknames and recipe comments.
--
-- The nickname is profiles.display_name. Signup fills it with the part of the e-mail before
-- "@"; nickname_chosen tells whether the user has seen the popup that lets them change it.

alter table public.profiles add column nickname_chosen boolean not null default false;
comment on column public.profiles.nickname_chosen is
  'false: the app asks for a nickname (display_name) at the next sign-in.';
grant update (nickname_chosen) on public.profiles to authenticated;

-------------------------------------------------------------------------------
-- Comments: whoever sees a recipe may read and write them
-------------------------------------------------------------------------------

create table public.recipe_comments (
  id         uuid primary key default gen_random_uuid(),
  recipe_id  uuid not null references public.recipes on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  body       text not null check (length(trim(body)) > 0),
  created_at timestamptz not null default now()
);
create index recipe_comments_recipe_idx on public.recipe_comments (recipe_id, created_at);

alter table public.recipe_comments enable row level security;

-- The subquery on recipes runs under the caller's RLS, so it only finds recipes they may see.
create policy "comments: members read" on public.recipe_comments
  for select to authenticated
  using (exists (select 1 from public.recipes r where r.id = recipe_id));
create policy "comments: members insert own" on public.recipe_comments
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.recipes r where r.id = recipe_id)
  );
-- Own comments; the cookbook's owner may remove any of them.
create policy "comments: author or owner delete" on public.recipe_comments
  for delete to authenticated
  using (exists (
    select 1 from public.recipes r
    where r.id = recipe_id
      and (user_id = (select auth.uid()) or public.has_cookbook_role(r.cookbook_id, array['owner']))
  ));

create policy "read-only accounts: no insert" on public.recipe_comments
  as restrictive for insert to authenticated with check (not public.is_read_only());
create policy "read-only accounts: no delete" on public.recipe_comments
  as restrictive for delete to authenticated using (not public.is_read_only());

revoke all on public.recipe_comments from anon, authenticated;
grant select, delete on public.recipe_comments to authenticated;
grant insert (recipe_id, body) on public.recipe_comments to authenticated;

-- The comments of a recipe with the authors' current nicknames, oldest first. Security definer:
-- an author who has since left the cookbook is hidden by the profiles policy.
create function public.list_recipe_comments(p_recipe_id uuid)
returns table (
  id uuid,
  user_id uuid,
  author text,
  body text,
  created_at timestamptz
)
language sql stable security definer set search_path = ''
as $$
  select c.id, c.user_id,
         coalesce(nullif(trim(p.display_name), ''), split_part(p.email, '@', 1), '?'),
         c.body, c.created_at
  from public.recipe_comments c
  join public.recipes r on r.id = c.recipe_id
  left join public.profiles p on p.user_id = c.user_id
  where c.recipe_id = p_recipe_id and public.has_cookbook_role(r.cookbook_id)
  order by c.created_at, c.id;
$$;
revoke execute on function public.list_recipe_comments(uuid) from public, anon;
grant execute on function public.list_recipe_comments(uuid) to authenticated;

-------------------------------------------------------------------------------
-- Limits
-------------------------------------------------------------------------------

insert into public.app_limits (key, value) values
  ('comment_len',          1000),
  ('comments_per_recipe',  500)
on conflict (key) do nothing;

create trigger recipe_comments_text_limits
  before insert or update of body on public.recipe_comments
  for each row execute function public.enforce_text_limits('body:comment_len');

create function public.limit_comments_per_recipe() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_limit integer := public.limit_of('comments_per_recipe');
begin
  if v_limit is not null
     and (select count(*) from public.recipe_comments c where c.recipe_id = new.recipe_id) >= v_limit then
    raise exception 'A recipe can have at most % comments', v_limit using errcode = '54000';
  end if;
  return new;
end;
$$;

create trigger recipe_comments_limit
  before insert on public.recipe_comments
  for each row execute function public.limit_comments_per_recipe();

-------------------------------------------------------------------------------
-- Interface texts
-------------------------------------------------------------------------------

insert into public.univ (key, lang, text) values
  ('common.close',              'hu', 'Bezárás'),
  ('nickname.title',            'hu', 'Válassz becenevet'),
  ('nickname.hint',             'hu', E'Ezen a néven láthat a többi felhasználó.\nKésőbb a Beállításokban megváltoztathatod.'),
  ('nickname.label',            'hu', 'Becenév'),
  ('nickname.required',         'hu', 'Írj be egy becenevet.'),
  ('comment.title',             'hu', 'Hozzászólások'),
  ('comment.none',              'hu', 'Még nincs hozzászólás.'),
  ('comment.placeholder',       'hu', 'Írj hozzászólást…'),
  ('comment.send',              'hu', 'Küldés'),
  ('comment.delete_title',      'hu', 'Hozzászólás törlése'),
  ('comment.delete_confirm',    'hu', 'Biztosan törlöd ezt a hozzászólást?'),
  ('limit.comment_len',         'hu', 'Hozzászólás (karakter)'),
  ('limit.comments_per_recipe', 'hu', 'Hozzászólások receptenként')
on conflict (key, lang) do update set text = excluded.text;
