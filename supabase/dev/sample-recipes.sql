-- Sample recipes for local development. Adds them to the default cookbook of
-- an existing user (create the account first).
--
-- Run (safe to repeat; existing recipe names are skipped):
--   npm run db:sample -- dev@kukta.test

\if :{?email}
\else
  \set email 'dev@kukta.test'
\endif

begin;

create temp table target as
select p.user_id, p.default_cookbook_id as cookbook_id
from public.profiles p
where p.email = lower(:'email') and p.default_cookbook_id is not null;

do $$ begin
  if not exists (select 1 from target) then
    raise exception 'No user with that email (or no default cookbook). Create the account first.';
  end if;
end $$;

-- name, description, is_fast, course code, side dishes, servings, instructions
create temp table sample (
  name text, description text, is_fast boolean, course text, side_dishes text[], servings int, instructions text
);

insert into sample values
  ('Paprikás csirke', 'Klasszikus tejfölös, paprikás csirkecomb.', false, 'main', '{galuska,nokedli}', 4, 'A hagymát zsíron üvegesre párolom, rászórom a pirospaprikát, majd hozzáadom a csirkét és kevés vizet. Puhára párolom, végül tejföllel behabarom.'),
  ('Gulyásleves', 'Marhahúsos, csipetkés leves bográcsban vagy fazékban.', false, 'soup', '{}', 6, 'A húst a hagymával és paprikával megpirítom, felöntöm vízzel, és a zöldségekkel együtt puhára főzöm.'),
  ('Rántott sajt', 'Panírozott trappista, tartármártással.', true, 'main', '{rizs,hasábburgonya}', 2, 'A sajtszeleteket lisztbe, tojásba, zsemlemorzsába forgatom, és forró olajban kisütöm.'),
  ('Lecsó', 'Paprikás-paradicsomos nyári egytál.', true, 'main', '{kenyér,rizs}', 4, null),
  ('Töltött káposzta', 'Savanyú káposztás, füstölt húsos, ünnepi étel.', false, 'main', '{kenyér}', 8, null),
  ('Somlói galuska', 'Piskóta, csokoládéöntet, tejszínhab.', false, 'dessert', '{}', 8, null),
  ('Palacsinta', 'Vékony tészta lekvárral vagy kakaóval.', true, 'dessert', '{}', 4, null),
  ('Túrós csusza', 'Tészta túróval, tejföllel és pörccel.', true, 'main', '{}', 3, null),
  ('Halászlé', 'Folyami halakból készült, paprikás leves.', false, 'soup', '{}', 6, null),
  ('Csirkepaprikás galuskával', null, false, 'main', '{galuska}', 4, null),
  ('Sertéspörkölt', 'Lassan főtt, szaftos pörkölt.', false, 'main', '{nokedli,főtt burgonya}', 6, null),
  ('Rakott krumpli', 'Tojásos, kolbászos, tejfölös rakott étel.', false, 'main', '{}', 6, null),
  ('Tejfölös uborkasaláta', 'Friss nyári saláta.', true, 'salad', '{}', 4, null),
  ('Paradicsomsaláta', 'Lilahagymás, ecetes paradicsom.', true, 'salad', '{}', 2, null),
  ('Rizibizi', 'Rizs zöldborsóval.', true, 'side', '{}', 4, null),
  ('Petrezselymes burgonya', null, true, 'side', '{}', 4, null),
  ('Tökfőzelék', 'Kapros, tejfölös főzelék.', true, 'main', '{fasírt}', 4, null),
  ('Fasírt', 'Darált húsos pogácsák.', false, 'main', '{főzelék,burgonyapüré}', 4, null),
  ('Bableves', 'Füstölt csülkös bableves.', false, 'soup', '{}', 6, null),
  ('Mákos guba', 'Kifliből, mákkal, vaníliás tejjel.', true, 'dessert', '{}', 4, null),
  ('Lángos', 'Fokhagymás, tejfölös, sajtos.', false, 'snack', '{}', 4, null),
  ('Zserbó', 'Diós-lekváros réteges sütemény.', false, 'dessert', '{}', 12, null),
  ('Gyümölcsleves', 'Hideg meggyleves tejföllel.', true, 'soup', '{}', 4, null),
  ('Rántotta', 'Tojásrántotta kolbásszal.', true, 'breakfast', '{kenyér}', 1, null),
  ('Vadas marha', 'Mustáros, tejszínes vadas mártással.', false, 'main', '{zsemlegombóc}', 6, null),
  ('Brassói aprópecsenye', 'Fokhagymás sertéshús kockára vágott burgonyával.', true, 'main', '{savanyúság}', 4, null),
  ('Hortobágyi palacsinta', 'Húsos töltelékkel, paprikás mártással.', false, 'starter', '{}', 4, null),
  ('Tartármártás', null, true, 'sauce', '{}', 4, null),
  ('Limonádé', 'Citromos, mentás házi limonádé.', true, 'drink', '{}', 4, null),
  ('Kakaós csiga', 'Élesztős tészta kakaós töltelékkel.', false, 'dessert', '{}', 12, null);

insert into public.recipes (cookbook_id, name, description, is_fast, course_type_id, side_dishes, servings, instructions, created_by)
select t.cookbook_id, s.name, s.description, s.is_fast, c.id, s.side_dishes, s.servings, s.instructions, t.user_id
from sample s
cross join target t
left join public.course_types c on c.code = s.course
where not exists (
  select 1 from public.recipes r where r.cookbook_id = t.cookbook_id and r.name = s.name
);

-- Ingredients for a few recipes.
insert into public.recipe_ingredients (recipe_id, position, quantity, unit_code, name, note)
select r.id, i.position, i.quantity, i.unit_code, i.name, i.note
from public.recipes r
join target t on t.cookbook_id = r.cookbook_id
join (values
  ('Paprikás csirke', 0, 1.2,  'kg',     'csirkecomb',        null),
  ('Paprikás csirke', 1, 2,    'fej',    'vöröshagyma',       'apróra vágva'),
  ('Paprikás csirke', 2, 1,    'ek',     'pirospaprika',      'édes'),
  ('Paprikás csirke', 3, 2,    'dl',     'tejföl',            null),
  ('Paprikás csirke', 4, 1,    'ek',     'liszt',             null),
  ('Paprikás csirke', 5, null, null,     'só, bors',          'ízlés szerint'),
  ('Rántott sajt',    0, 40,   'dkg',    'trappista sajt',    '1 cm-es szeletekben'),
  ('Rántott sajt',    1, 2,    'db',     'tojás',             null),
  ('Rántott sajt',    2, 0.5,  'bogre',  'liszt',             null),
  ('Rántott sajt',    3, 1,    'bogre',  'zsemlemorzsa',      null),
  ('Rántott sajt',    4, 5,    'dl',     'olaj',              'a sütéshez'),
  ('Lecsó',           0, 1,    'kg',     'tölteni való paprika', null),
  ('Lecsó',           1, 50,   'dkg',    'paradicsom',        null),
  ('Lecsó',           2, 1,    'fej',    'vöröshagyma',       null),
  ('Lecsó',           3, 0.25, 'tk',     'só',                null),
  ('Palacsinta',      0, 2,    'db',     'tojás',             null),
  ('Palacsinta',      1, 20,   'dkg',    'liszt',             null),
  ('Palacsinta',      2, 3,    'dl',     'tej',               null),
  ('Palacsinta',      3, 2,    'dl',     'szódavíz',          null),
  ('Palacsinta',      4, 1,    'csipet', 'só',                null)
) as i(recipe_name, position, quantity, unit_code, name, note) on i.recipe_name = r.name
where not exists (select 1 from public.recipe_ingredients x where x.recipe_id = r.id);

select count(*) as recipes_in_cookbook
from public.recipes r join target t on t.cookbook_id = r.cookbook_id;

commit;
