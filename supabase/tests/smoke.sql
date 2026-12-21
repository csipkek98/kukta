-- Smoke test for the schema, RLS and RPCs. Runs in a transaction and rolls back.
-- Run: npm run db:smoke
begin;

-- Two users; the signup trigger gives each a profile and a first cookbook.
insert into auth.users (id, instance_id, aud, role, email)
values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'anna@example.com'),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'bela@example.com');

create temp table ctx (k text primary key, v text);
grant all on ctx to authenticated;

do $$
declare
  v_users uuid[] := array['00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b2']::uuid[];
begin
  assert (select count(*) from public.profiles where user_id = any (v_users) and default_cookbook_id is not null) = 2,
    'profiles + default cookbooks created';
  assert (select count(*) from public.cookbook_members where user_id = any (v_users) and role = 'owner') = 2,
    'creators are owners';
  assert (select count(*) from public.profiles where user_id = any (v_users) and can_invite) = 0,
    'new accounts cannot invite by default';
end $$;

-- The rest of the test needs accounts that may invite.
update public.profiles set can_invite = true
where user_id in ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b2');

-- The signup cookbooks are personal (no invites, no leaving/deleting). The sharing
-- scenarios below need a shareable one, so Anna's is made shareable; Béla's stays personal.
update public.cookbooks set is_personal = false where created_by = '00000000-0000-0000-0000-0000000000a1';

-- Act as Anna.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","email":"anna@example.com","role":"authenticated"}', true);

do $$
declare
  v_cookbook uuid;
  v_recipe uuid;
  v_random jsonb;
begin
  select id into v_cookbook from public.cookbooks;   -- RLS: only Anna's
  assert (select count(*) from public.cookbooks) = 1, 'Anna sees only her cookbook';
  insert into ctx values ('cookbook', v_cookbook);

  v_recipe := public.save_recipe(
    jsonb_build_object('cookbook_id', v_cookbook, 'name', ' Paprikás csirke ', 'is_fast', false,
                       'course_type_id', 3, 'side_dishes', jsonb_build_array('Galuska ', 'rizs', 'rizs', ' ')),
    '[{"quantity":"1","unit_code":"kg","name":"csirkecomb"},{"quantity":"","name":"só","note":"ízlés szerint"},{"name":"  "}]'
  );
  insert into ctx values ('recipe', v_recipe);

  assert (select name from public.recipes where id = v_recipe) = 'Paprikás csirke', 'name trimmed';
  assert (select side_dishes from public.recipes where id = v_recipe) = array['galuska', 'rizs'], 'side dishes normalized';
  assert (select count(*) from public.recipe_ingredients where recipe_id = v_recipe) = 2, 'blank ingredient skipped';

  perform public.save_recipe(
    jsonb_build_object('id', v_recipe, 'cookbook_id', v_cookbook, 'name', 'Paprikás csirke', 'is_fast', true, 'side_dishes', '["rizs"]'::jsonb),
    '[{"quantity":"0.5","unit_code":"kg","name":"csirkemell"}]'
  );
  assert (select count(*) from public.recipe_ingredients where recipe_id = v_recipe) = 1, 'ingredients replaced on edit';

  perform public.save_recipe(jsonb_build_object('cookbook_id', v_cookbook, 'name', 'Lassú pörkölt', 'is_fast', false), '[]');

  assert (select count(*) from public.generate_menu(v_cookbook, 5)) = 2, 'menu: any speed';
  assert (select count(*) from public.generate_menu(v_cookbook, 5, 'fast')) = 1, 'menu: fast only';
  assert (select count(*) from public.generate_menu(v_cookbook, 5, 'slow')) = 1, 'menu: slow only';

  v_random := public.random_recipe(v_cookbook, null, null, 'Rizs');
  assert v_random ->> 'name' = 'Paprikás csirke', 'random by side dish';
  assert jsonb_array_length(v_random -> 'ingredients') = 1, 'random includes ingredients';
  assert public.random_recipe(v_cookbook, null, null, 'tészta') is null, 'random: no match is null';
  assert public.random_recipe(v_cookbook, p_exclude => array[v_recipe]) ->> 'name' = 'Lassú pörkölt', 'random skips excluded';
  assert public.random_recipe(v_cookbook, p_side_dish => 'rizs', p_exclude => array[v_recipe]) is null, 'random: all excluded is null';
  assert (select array_agg(s) from public.side_dish_options(v_cookbook) s) = array['rizs'], 'side dish options';

  perform public.save_recipe(
    jsonb_build_object('id', v_recipe, 'cookbook_id', v_cookbook, 'name', 'Paprikás csirke', 'is_fast', true,
                       'side_dishes', '["rizs"]'::jsonb, 'image_path', v_cookbook || '/' || v_recipe || '.jpg'),
    '[{"name":"csirkemell"}]'
  );
  perform public.save_recipe(
    jsonb_build_object('id', v_recipe, 'cookbook_id', v_cookbook, 'name', 'Paprikás csirke', 'is_fast', true,
                       'side_dishes', '["rizs"]'::jsonb),
    '[{"name":"csirkemell"}]'
  );
  assert (select image_path from public.recipes where id = v_recipe) is not null, 'payload without image_path keeps photo';
  insert into storage.objects (bucket_id, name) values ('recipe-images', v_cookbook || '/' || v_recipe || '.jpg');

  assert exists (select 1 from public.invitable_users(v_cookbook) where email = 'bela@example.com'),
    'owner can pick a non-member';
  assert not exists (select 1 from public.invitable_users(v_cookbook) where email = 'anna@example.com'),
    'members are not listed';

  insert into public.cookbook_invites (cookbook_id, email, role, invited_by)
  values (v_cookbook, 'bela@example.com', 'viewer', auth.uid());
  assert not exists (select 1 from public.invitable_users(v_cookbook) where email = 'bela@example.com'),
    'already invited users are not listed';

  perform public.add_to_cart(v_recipe);
  perform public.add_to_cart(v_recipe);
  assert (select count(*) from public.cart_recipes) = 1, 'adding twice keeps one cart entry';
  assert (select count(*) from public.cart_items where not checked) = 1, 'ingredients copied to the cart';
  update public.cart_items set checked = true;
  assert (select count(*) from public.cart_items where checked) = 1, 'cart item ticked';

  -- Editing the recipe updates the cart: a new line comes unticked, an untouched one stays ticked.
  perform public.save_recipe(
    jsonb_build_object('id', v_recipe, 'cookbook_id', v_cookbook, 'name', 'Paprikás csirke', 'is_fast', true, 'side_dishes', '["rizs"]'::jsonb),
    '[{"name":"csirkemell"},{"name":"só"}]'
  );
  assert (select count(*) from public.cart_items) = 2, 'cart follows an added ingredient';
  assert (select checked from public.cart_items where name = 'csirkemell'), 'untouched ingredient stays ticked';
  assert not (select checked from public.cart_items where name = 'só'), 'new ingredient is unticked';
  -- A changed ingredient loses its tick.
  perform public.save_recipe(
    jsonb_build_object('id', v_recipe, 'cookbook_id', v_cookbook, 'name', 'Paprikás csirke', 'is_fast', true, 'side_dishes', '["rizs"]'::jsonb),
    '[{"quantity":"1","unit_code":"kg","name":"csirkemell"}]'
  );
  assert (select count(*) from public.cart_items) = 1, 'cart follows a removed ingredient';
  assert not (select checked from public.cart_items), 'changed ingredient is unticked';

  -- The last owner cannot leave.
  begin
    delete from public.cookbook_members where cookbook_id = v_cookbook and user_id = auth.uid();
    assert false, 'last owner removal must fail';
  exception when raise_exception then null;
  end;
end $$;

-- Act as Béla.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2","email":"bela@example.com","role":"authenticated"}', true);

do $$
declare
  v_cookbook uuid := (select v from ctx where k = 'cookbook');
  v_recipe uuid := (select v from ctx where k = 'recipe');
  v_invite uuid;
  v_count int;
begin
  assert (select count(*) from public.recipes) = 0, 'Béla cannot see Anna''s recipes';
  assert (select count(*) from storage.objects where bucket_id = 'recipe-images') = 0, 'photo hidden from non-member';
  begin
    insert into storage.objects (bucket_id, name) values ('recipe-images', v_cookbook || '/' || gen_random_uuid() || '.jpg');
    assert false, 'non-member upload must fail';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.save_recipe(
      jsonb_build_object('cookbook_id', (select id from public.cookbooks), 'name', 'Lopott kép',
                         'image_path', v_cookbook || '/' || v_recipe || '.jpg'),
      '[]');
    assert false, 'attaching another cookbook''s photo must fail';
  exception when insufficient_privilege then null;
  end;
  assert public.random_recipe(v_cookbook) is null, 'random respects RLS';
  assert (select count(*) from public.invitable_users(v_cookbook)) = 0, 'non-owner gets no user list';

  assert (select count(*) from public.cart_recipes) = 0, 'carts are private';
  assert (select count(*) from public.cart_items) = 0, 'cart items are private';
  begin
    perform public.add_to_cart(v_recipe);
    assert false, 'adding an unreadable recipe must fail';
  exception when no_data_found then null;
  end;

  select id into v_invite from public.cookbook_invites;
  assert v_invite is not null, 'invitee sees invite';
  assert (select cookbook_name from public.my_pending_invites()) = 'Saját receptek',
    'my_pending_invites shows the cookbook name before joining';
  assert (select invited_by_email from public.my_pending_invites()) = 'anna@example.com',
    'my_pending_invites shows the inviter';
  assert public.accept_invite(v_invite) = v_cookbook, 'accept invite';

  assert (select count(*) from public.recipes) = 2, 'viewer reads shared recipes';
  assert (select count(*) from storage.objects where bucket_id = 'recipe-images') = 1, 'viewer reads the photo';
  assert (select count(*) from public.cookbooks) = 2, 'Béla sees own + shared cookbook';
  assert (select count(*) from public.profiles) = 2, 'co-member profile visible';

  -- Viewer cannot write.
  update public.recipes set name = 'Feltört' where id = v_recipe;
  get diagnostics v_count = row_count;
  assert v_count = 0, 'viewer update blocked';
  begin
    perform public.save_recipe(jsonb_build_object('cookbook_id', v_cookbook, 'name', 'X'), '[]');
    assert false, 'viewer insert must fail';
  exception when insufficient_privilege then null;
  end;

  -- A member (even a viewer) may pick a shared cookbook as default.
  update public.profiles set default_cookbook_id = v_cookbook where user_id = auth.uid();

  -- Leaving clears the default.
  delete from public.cookbook_members where cookbook_id = v_cookbook and user_id = auth.uid();
  assert (select default_cookbook_id from public.profiles where user_id = auth.uid()) is null, 'leaving clears default';
  assert (select count(*) from public.recipes) = 0, 'after leaving, recipes hidden';
end $$;

-- Anna can invite Béla again after he left (the old invite was accepted).
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","email":"anna@example.com","role":"authenticated"}', true);
do $$ begin
  insert into public.cookbook_invites (cookbook_id, email, role, invited_by)
  values ((select v::uuid from ctx where k = 'cookbook'), 'bela@example.com', 'editor', auth.uid());
  begin
    insert into public.cookbook_invites (cookbook_id, email, role, invited_by)
    values ((select v::uuid from ctx where k = 'cookbook'), 'bela@example.com', 'viewer', auth.uid());
    assert false, 'second open invite to the same email must fail';
  exception when unique_violation then null;
  end;
end $$;

-- Read-only account: Anna keeps her read access, but every write is refused.
reset role;
update public.profiles set is_read_only = true where user_id = '00000000-0000-0000-0000-0000000000a1';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","email":"anna@example.com","role":"authenticated"}', true);
do $$
declare
  v_cookbook uuid := (select v::uuid from ctx where k = 'cookbook');
  v_recipe uuid := (select v::uuid from ctx where k = 'recipe');
  v_count int;
begin
  assert public.is_read_only(), 'flag is seen';
  assert (select count(*) from public.recipes where cookbook_id = v_cookbook) = 2, 'read-only account still reads';

  update public.recipes set name = 'Feltört' where id = v_recipe;
  get diagnostics v_count = row_count;
  assert v_count = 0, 'read-only: update blocked';
  delete from public.recipes where id = v_recipe;
  get diagnostics v_count = row_count;
  assert v_count = 0, 'read-only: delete blocked';
  delete from public.recipe_ingredients where recipe_id = v_recipe;
  get diagnostics v_count = row_count;
  assert v_count = 0, 'read-only: ingredient delete blocked';
  update public.cookbooks set name = 'Feltört' where id = v_cookbook;
  get diagnostics v_count = row_count;
  assert v_count = 0, 'read-only: rename blocked';
  update public.profiles set language = 'en' where user_id = auth.uid();
  get diagnostics v_count = row_count;
  assert v_count = 0, 'read-only: profile update blocked';

  begin
    perform public.save_recipe(jsonb_build_object('cookbook_id', v_cookbook, 'name', 'X'), '[]');
    assert false, 'read-only: save_recipe must fail';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.cookbook_invites (cookbook_id, email, role, invited_by)
    values (v_cookbook, 'carla@example.com', 'viewer', auth.uid());
    assert false, 'read-only: invite must fail';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.create_cookbook('Új');
    assert false, 'read-only: create_cookbook must fail';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.add_to_cart(v_recipe);
    assert false, 'read-only: add_to_cart must fail';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.accept_invite(gen_random_uuid());
    assert false, 'read-only: accept_invite must fail';
  exception when insufficient_privilege then null;
  end;
  assert (select count(*) from public.invitable_users(v_cookbook)) = 0, 'read-only: no user list to invite from';
end $$;

reset role;
update public.profiles set is_read_only = false where user_id = '00000000-0000-0000-0000-0000000000a1';

-- Account with can_invite = false: everything else works, inviting does not.
reset role;
update public.profiles set can_invite = false where user_id = '00000000-0000-0000-0000-0000000000a1';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","email":"anna@example.com","role":"authenticated"}', true);
do $$
declare
  v_cookbook uuid := (select v::uuid from ctx where k = 'cookbook');
  v_recipe uuid := (select v::uuid from ctx where k = 'recipe');
  v_count int;
begin
  assert not public.can_invite(), 'no-invite flag is seen';
  update public.recipes set name = name where id = v_recipe;
  get diagnostics v_count = row_count;
  assert v_count = 1, 'no-invite account can still edit';
  begin
    insert into public.cookbook_invites (cookbook_id, email, role, invited_by)
    values (v_cookbook, 'dora@example.com', 'viewer', auth.uid());
    assert false, 'no-invite: invite must fail';
  exception when insufficient_privilege then null;
  end;
  assert (select count(*) from public.invitable_users(v_cookbook)) = 0, 'no-invite: no user list to invite from';
end $$;

reset role;
update public.profiles set can_invite = true where user_id = '00000000-0000-0000-0000-0000000000a1';

-- Admin: only an admin lists accounts and changes permissions.
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","email":"anna@example.com","role":"authenticated"}', true);
do $$
begin
  assert not public.is_admin(), 'new accounts are not admins';
  begin
    perform * from public.admin_list_users();
    assert false, 'non-admin: admin_list_users must fail';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.admin_set_permissions('00000000-0000-0000-0000-0000000000b2', true, true, false);
    assert false, 'non-admin: admin_set_permissions must fail';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.profiles set is_admin = true where user_id = auth.uid();
    assert false, 'users cannot grant themselves admin';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
update public.profiles set is_admin = true where user_id = '00000000-0000-0000-0000-0000000000a1';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","email":"anna@example.com","role":"authenticated"}', true);
do $$
begin
  assert (select count(*) from public.admin_list_users() where email in ('anna@example.com', 'bela@example.com')) = 2,
    'admin lists every account';
  perform public.admin_set_permissions('00000000-0000-0000-0000-0000000000b2', true, false, false);
  assert (select is_read_only and not can_invite from public.admin_list_users() where email = 'bela@example.com'),
    'admin changed the permissions';
  begin
    perform public.admin_set_permissions('00000000-0000-0000-0000-0000000000a1', false, true, false);
    assert false, 'admin cannot remove their own admin right';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
update public.profiles set is_admin = false, is_read_only = false, can_invite = true
where user_id in ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b2');

-- Personal cookbook (the signup one): no invites, no leaving, no deleting.
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2","email":"bela@example.com","role":"authenticated"}', true);
do $$
declare
  v_personal uuid;
  v_shared uuid;
  v_count int;
begin
  select id into v_personal from public.cookbooks where is_personal and created_by = auth.uid();
  assert v_personal is not null, 'signup cookbook is personal';

  begin
    insert into public.cookbook_invites (cookbook_id, email, role, invited_by)
    values (v_personal, 'carla@example.com', 'viewer', auth.uid());
    assert false, 'personal: invite must fail';
  exception when insufficient_privilege then null;
  end;

  delete from public.cookbook_members where cookbook_id = v_personal and user_id = auth.uid();
  get diagnostics v_count = row_count;
  assert v_count = 0, 'personal: owner cannot leave';
  assert exists (select 1 from public.cookbook_members where cookbook_id = v_personal and user_id = auth.uid()),
    'personal: membership kept';

  delete from public.cookbooks where id = v_personal;
  get diagnostics v_count = row_count;
  assert v_count = 0, 'personal: cannot be deleted';
  assert exists (select 1 from public.cookbooks where id = v_personal), 'personal: cookbook kept';

  -- A cookbook created later is shareable and deletable.
  v_shared := (public.create_cookbook('Közös')).id;
  assert not (select is_personal from public.cookbooks where id = v_shared), 'created cookbooks are not personal';
  insert into public.cookbook_invites (cookbook_id, email, role, invited_by)
  values (v_shared, 'carla@example.com', 'viewer', auth.uid());
  delete from public.cookbooks where id = v_shared;
  get diagnostics v_count = row_count;
  assert v_count = 1, 'shared cookbook can be deleted';
end $$;

-- Limits and admin functions.
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","email":"anna@example.com","role":"authenticated"}', true);
do $$
declare
  v_cookbook uuid := (select default_cookbook_id from public.profiles where user_id = auth.uid());
begin
  -- A non-admin cannot change limits or texts, and cannot write the tables directly.
  begin
    perform public.admin_set_limit('recipe_name_len', 5);
    assert false, 'limits: non-admin must be refused';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.admin_set_univ('smoke.key', 'hu', 'x');
    assert false, 'univ: non-admin must be refused';
  exception when insufficient_privilege then null;
  end;

  -- The default limit is enforced.
  begin
    insert into public.recipes (cookbook_id, name) values (v_cookbook, repeat('x', 201));
    assert false, 'limits: long name must be refused';
  exception when program_limit_exceeded then null;
  end;
end $$;

reset role;
update public.profiles set is_admin = true where user_id = '00000000-0000-0000-0000-0000000000a1';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","email":"anna@example.com","role":"authenticated"}', true);
do $$
declare
  v_cookbook uuid := (select default_cookbook_id from public.profiles where user_id = auth.uid());
begin
  perform public.admin_set_limit('recipe_name_len', 5);
  begin
    insert into public.recipes (cookbook_id, name) values (v_cookbook, 'abcdef');
    assert false, 'limits: the lowered limit must apply';
  exception when program_limit_exceeded then null;
  end;
  insert into public.recipes (cookbook_id, name) values (v_cookbook, 'abcde');

  begin
    perform public.admin_set_limit('recipe_name_len', 0);
    assert false, 'limits: value 0 must be refused';
  exception when invalid_parameter_value then null;
  end;

  perform public.admin_set_univ('smoke.key', 'hu', 'szöveg');
  perform public.admin_set_univ('smoke.key', 'hu', 'másik');
  assert (select text from public.univ where key = 'smoke.key' and lang = 'hu') = 'másik', 'univ: admin can set a text';
end $$;

-- Comments: members write and read them, with the author's nickname; outsiders do not.
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","email":"anna@example.com","role":"authenticated"}', true);
do $$
declare
  v_recipe uuid;
begin
  insert into public.recipes (cookbook_id, name)
  select default_cookbook_id, 'komm' from public.profiles where user_id = auth.uid()
  returning id into v_recipe;
  insert into ctx values ('commented', v_recipe);

  update public.profiles set display_name = 'Panni', nickname_chosen = true where user_id = auth.uid();
  insert into public.recipe_comments (recipe_id, body) values (v_recipe, 'Finom lett');
  assert (select author from public.list_recipe_comments(v_recipe)) = 'Panni', 'comment shows the nickname';

  begin
    insert into public.recipe_comments (recipe_id, body) values (v_recipe, '  ');
    assert false, 'comments: blank must be refused';
  exception when check_violation then null;
  end;
end $$;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2","email":"bela@example.com","role":"authenticated"}', true);
do $$
declare
  v_recipe uuid := (select v from ctx where k = 'commented');
  v_rows integer;
begin
  assert (select count(*) from public.list_recipe_comments(v_recipe)) = 0, 'outsider reads no comments';
  assert (select count(*) from public.recipe_comments where recipe_id = v_recipe) = 0, 'outsider sees no rows';
  delete from public.recipe_comments where recipe_id = v_recipe;
  get diagnostics v_rows = row_count;
  assert v_rows = 0, 'outsider deletes nothing';
  begin
    insert into public.recipe_comments (recipe_id, body) values (v_recipe, 'x');
    assert false, 'comments: outsider must be refused';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Replies and votes.
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","email":"anna@example.com","role":"authenticated"}', true);
do $$
declare
  v_recipe uuid := (select v from ctx where k = 'commented');
  v_top uuid := (select id from public.recipe_comments where recipe_id = (select v::uuid from ctx where k = 'commented'));
  v_reply uuid;
begin
  insert into ctx values ('comment', v_top);
  insert into public.recipe_comments (recipe_id, parent_id, body) values (v_recipe, v_top, 'Válasz');
  select id into v_reply from public.recipe_comments where parent_id = v_top;

  begin
    insert into public.recipe_comments (recipe_id, parent_id, body) values (v_recipe, v_reply, 'x');
    assert false, 'comments: no reply to a reply';
  exception when check_violation then null;
  end;
  begin
    insert into public.recipe_comment_votes (comment_id) values (v_top);
    assert false, 'votes: own comment must be refused';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2","email":"bela@example.com","role":"authenticated"}', true);
do $$ begin
  begin
    insert into public.recipe_comment_votes (comment_id) values ((select v::uuid from ctx where k = 'comment'));
    assert false, 'votes: outsider must be refused';
  exception when insufficient_privilege then null;
  end;
end $$;

-- A vote of another account (inserted directly) is counted; deleting the comment removes replies and votes.
reset role;
insert into public.recipe_comment_votes (comment_id, user_id)
select v::uuid, '00000000-0000-0000-0000-0000000000b2' from ctx where k = 'comment';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","email":"anna@example.com","role":"authenticated"}', true);
do $$
declare
  v_recipe uuid := (select v from ctx where k = 'commented');
  v_top uuid := (select v from ctx where k = 'comment');
begin
  assert (select votes from public.list_recipe_comments(v_recipe) where id = v_top) = 1, 'vote counted';
  assert not (select voted from public.list_recipe_comments(v_recipe) where id = v_top), 'not my vote';
  delete from public.recipe_comments where id = v_top;
  assert (select count(*) from public.list_recipe_comments(v_recipe)) = 0, 'replies go with the comment';
end $$;

-- Anonymous: univ readable, recipes not.
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$ begin
  assert (select count(*) from public.univ where lang = 'hu') > 50, 'anon reads univ';
end $$;

select 'SMOKE TEST PASSED' as result;
rollback;
