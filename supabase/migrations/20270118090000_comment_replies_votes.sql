-- Replies to comments (one level deep) and "helpful" votes on comments.

alter table public.recipe_comments
  add column parent_id uuid references public.recipe_comments on delete cascade;
create index recipe_comments_parent_idx on public.recipe_comments (parent_id);
grant insert (parent_id) on public.recipe_comments to authenticated;

-- A reply stays on its parent's recipe, and a reply cannot be replied to (the app
-- puts such an answer under the same parent).
create function public.check_comment_parent() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.parent_id is not null and not exists (
    select 1 from public.recipe_comments c
    where c.id = new.parent_id and c.recipe_id = new.recipe_id and c.parent_id is null
  ) then
    raise exception 'Invalid parent comment' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger recipe_comments_parent
  before insert or update of parent_id, recipe_id on public.recipe_comments
  for each row execute function public.check_comment_parent();

-------------------------------------------------------------------------------
-- Votes: one per user and comment, not on one's own comment
-------------------------------------------------------------------------------

create table public.recipe_comment_votes (
  comment_id uuid not null references public.recipe_comments on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

alter table public.recipe_comment_votes enable row level security;

-- Counts come from list_recipe_comments(), so a user only needs their own rows.
create policy "votes: own read" on public.recipe_comment_votes
  for select to authenticated using (user_id = (select auth.uid()));
-- The subquery runs under the caller's RLS: only comments on recipes they may see.
create policy "votes: members insert own" on public.recipe_comment_votes
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.recipe_comments c
      where c.id = comment_id and c.user_id <> (select auth.uid())
    )
  );
create policy "votes: own delete" on public.recipe_comment_votes
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "read-only accounts: no insert" on public.recipe_comment_votes
  as restrictive for insert to authenticated with check (not public.is_read_only());
create policy "read-only accounts: no delete" on public.recipe_comment_votes
  as restrictive for delete to authenticated using (not public.is_read_only());

revoke all on public.recipe_comment_votes from anon, authenticated;
grant select, delete on public.recipe_comment_votes to authenticated;
grant insert (comment_id) on public.recipe_comment_votes to authenticated;

-------------------------------------------------------------------------------
-- The comment list, now with the parent and the votes
-------------------------------------------------------------------------------

drop function public.list_recipe_comments(uuid);
create function public.list_recipe_comments(p_recipe_id uuid)
returns table (
  id uuid,
  parent_id uuid,
  user_id uuid,
  author text,
  body text,
  created_at timestamptz,
  votes integer,
  voted boolean
)
language sql stable security definer set search_path = ''
as $$
  select c.id, c.parent_id, c.user_id,
         coalesce(nullif(trim(p.display_name), ''), split_part(p.email, '@', 1), '?'),
         c.body, c.created_at,
         (select count(*)::integer from public.recipe_comment_votes v where v.comment_id = c.id),
         exists (
           select 1 from public.recipe_comment_votes v
           where v.comment_id = c.id and v.user_id = (select auth.uid())
         )
  from public.recipe_comments c
  join public.recipes r on r.id = c.recipe_id
  left join public.profiles p on p.user_id = c.user_id
  where c.recipe_id = p_recipe_id and public.has_cookbook_role(r.cookbook_id)
  order by c.created_at, c.id;
$$;
revoke execute on function public.list_recipe_comments(uuid) from public, anon;
grant execute on function public.list_recipe_comments(uuid) to authenticated;

insert into public.univ (key, lang, text) values
  ('age.now',                     'hu', 'most'),
  ('age.minute',                  'hu', '{count} p'),
  ('age.hour',                    'hu', '{count} ó'),
  ('age.day',                     'hu', '{count} n'),
  ('age.week',                    'hu', '{count} h'),
  ('age.month',                   'hu', '{count} hó'),
  ('age.year',                    'hu', '{count} é'),
  ('comment.reply',               'hu', 'Válasz'),
  ('comment.reply_placeholder',   'hu', 'Válasz neki: {name}'),
  ('comment.vote',                'hu', 'Hasznos'),
  ('comment.unvote',              'hu', 'Mégsem hasznos'),
  ('comment.votes',               'hu', '{count} ember találta hasznosnak'),
  ('comment.delete_with_replies', 'hu', 'Biztosan törlöd ezt a hozzászólást? A rá érkezett válaszok is törlődnek.')
on conflict (key, lang) do update set text = excluded.text;
