-- Custom units: unit_code may hold any short text. Codes that exist in public.units
-- keep their univ label (unit.<code>); anything else is shown as typed.

alter table public.recipe_ingredients drop constraint if exists recipe_ingredients_unit_code_fkey;
alter table public.cart_items         drop constraint if exists cart_items_unit_code_fkey;

alter table public.recipe_ingredients
  add constraint recipe_ingredients_unit_code_len check (unit_code is null or char_length(unit_code) <= 30);
alter table public.cart_items
  add constraint cart_items_unit_code_len check (unit_code is null or char_length(unit_code) <= 30);
