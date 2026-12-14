-- Shopping cart: each user collects recipes and ticks off the ingredients they have.
-- The name and ingredients are copied, so a later edit of the recipe does not
-- disturb the ticks, and the cart keeps working if the recipe is deleted.

create table public.cart_recipes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  recipe_id   uuid references public.recipes on delete set null,
  name        text not null,
  created_at  timestamptz not null default now(),
  unique (user_id, recipe_id)
);
create index cart_recipes_recipe_idx on public.cart_recipes (recipe_id);

create table public.cart_items (
  id              uuid primary key default gen_random_uuid(),
  cart_recipe_id  uuid not null references public.cart_recipes on delete cascade,
  position        smallint not null,
  quantity        numeric,
  unit_code       text references public.units on update cascade,
  name            text not null,
  note            text,
  checked         boolean not null default false,
  unique (cart_recipe_id, position)
);

alter table public.cart_recipes enable row level security;
alter table public.cart_items   enable row level security;

-- A cart is private: only its owner sees or changes it.
create policy "cart recipes: own" on public.cart_recipes
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "cart items: own" on public.cart_items
  for all to authenticated
  using (exists (
    select 1 from public.cart_recipes c
    where c.id = cart_recipe_id and c.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.cart_recipes c
    where c.id = cart_recipe_id and c.user_id = (select auth.uid())
  ));

revoke all on public.cart_recipes, public.cart_items from anon, authenticated;
grant select, insert, delete on public.cart_recipes, public.cart_items to authenticated;
grant update (checked) on public.cart_items to authenticated;

-- Put a recipe the caller can read into their cart. A recipe already there is left as it is.
create function public.add_to_cart(p_recipe_id uuid) returns void
language plpgsql set search_path = ''
as $$
declare
  v_name text;
  v_cart_id uuid;
begin
  select name into v_name from public.recipes where id = p_recipe_id;
  if not found then
    raise exception 'Recipe not found' using errcode = 'P0002';
  end if;

  insert into public.cart_recipes (recipe_id, name)
  values (p_recipe_id, v_name)
  on conflict (user_id, recipe_id) do nothing
  returning id into v_cart_id;

  if v_cart_id is null then
    return;
  end if;

  insert into public.cart_items (cart_recipe_id, position, quantity, unit_code, name, note)
  select v_cart_id, position, quantity, unit_code, name, note
  from public.recipe_ingredients
  where recipe_id = p_recipe_id;
end;
$$;

revoke execute on function public.add_to_cart(uuid) from public, anon;
grant execute on function public.add_to_cart(uuid) to authenticated;

insert into public.univ (key, lang, text) values
  ('tab.cart',             'hu', 'Kosár'),
  ('cart.add',             'hu', 'Kosárba'),
  ('cart.in_cart',         'hu', 'Kosárban'),
  ('cart.add_failed',      'hu', 'Nem sikerült a kosárba tenni.'),
  ('cart.empty',           'hu', 'A kosár üres. Egy recept oldalán a „Kosárba” gombbal tehetsz bele.'),
  ('cart.browse',          'hu', 'Receptek böngészése'),
  ('cart.by_recipe',       'hu', 'Receptenként'),
  ('cart.to_buy',          'hu', 'Bevásárlólista'),
  ('cart.remaining',       'hu', 'Még {count} tételt kell megvenni'),
  ('cart.all_done',        'hu', 'Minden megvan!'),
  ('cart.checked',         'hu', 'Megvan: {done} / {total}'),
  ('cart.bought',          'hu', 'Már megvan'),
  ('cart.remove',          'hu', 'Eltávolítás a kosárból'),
  ('cart.remove_confirm',  'hu', 'Kiveszed a kosárból: {name}? A pipák is elvesznek.'),
  ('cart.clear',           'hu', 'Kosár ürítése'),
  ('cart.clear_confirm',   'hu', 'Minden recept és pipa törlődik a kosárból.')
on conflict (key, lang) do update set text = excluded.text;
