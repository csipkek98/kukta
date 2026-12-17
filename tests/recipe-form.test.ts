import { describe, expect, it } from 'vitest';

import {
  emptyRecipe,
  formToPayload,
  ingredientSchema,
  normalizeSideDish,
  recipeFormSchema,
  recipeToForm,
} from '../src/lib/recipe-form';

const valid = () => ({ ...emptyRecipe('cb1'), name: 'Gulyás' });
const messages = (r: { success: boolean; error?: { issues: { message: string }[] } }) =>
  r.error?.issues.map((i) => i.message) ?? [];

describe('recipeFormSchema', () => {
  it('accepts a minimal recipe (empty ingredient rows are fine)', () => {
    expect(recipeFormSchema.safeParse(valid()).success).toBe(true);
  });
  it('requires a name and a cookbook', () => {
    const r = recipeFormSchema.safeParse({ ...valid(), name: '  ', cookbook_id: '' });
    expect(messages(r)).toEqual(expect.arrayContaining(['recipe.name_required', 'recipe.cookbook_required']));
  });
  it.each(['', '4', '9999'])('accepts servings %j', (servings) => {
    expect(recipeFormSchema.safeParse({ ...valid(), servings }).success).toBe(true);
  });
  it.each(['0', '-1', '10000', '1.5', 'x'])('rejects servings %j', (servings) => {
    expect(messages(recipeFormSchema.safeParse({ ...valid(), servings }))).toContain('recipe.servings_invalid');
  });
  it('validates ingredient quantities', () => {
    const ingredients = [{ quantity: 'sok', unit_code: null, name: 'só', note: '' }];
    expect(messages(recipeFormSchema.safeParse({ ...valid(), ingredients }))).toContain('recipe.quantity_invalid');
  });
});

describe('ingredientSchema', () => {
  const row = (o: object) => ({ quantity: '', unit_code: null, name: '', note: '', ...o });
  it('allows a completely empty row', () => {
    expect(ingredientSchema.safeParse(row({})).success).toBe(true);
  });
  it('requires a name when other fields are filled', () => {
    for (const o of [{ quantity: '2' }, { unit_code: 'g' }, { note: 'finom' }]) {
      const r = ingredientSchema.safeParse(row(o));
      expect(messages(r)).toContain('recipe.ingredient_name_required');
    }
  });
  it('accepts fraction quantities', () => {
    expect(ingredientSchema.safeParse(row({ quantity: '1 1/2', name: 'liszt' })).success).toBe(true);
  });
});

describe('formToPayload / recipeToForm', () => {
  it('trims, drops empty rows and parses numbers', () => {
    const payload = formToPayload(
      {
        ...valid(),
        name: '  Gulyás ',
        servings: ' 4 ',
        ingredients: [
          { quantity: '1½', unit_code: 'kg', name: ' marhahús ', note: ' kockázva ' },
          { quantity: '', unit_code: null, name: '', note: '' },
        ],
      },
      'r1',
    );
    expect(payload.p_recipe).toMatchObject({ id: 'r1', name: 'Gulyás', servings: 4 });
    expect(payload.p_ingredients).toEqual([
      { quantity: 1.5, unit_code: 'kg', name: 'marhahús', note: 'kockázva' },
    ]);
  });
  it('omits id for new recipes and null servings when blank', () => {
    const { p_recipe } = formToPayload(valid());
    expect(p_recipe).not.toHaveProperty('id');
    expect(p_recipe.servings).toBeNull();
  });
  it('round-trips stored recipes through the form', () => {
    const form = recipeToForm({
      name: 'Leves', cookbook_id: 'cb1', description: null, instructions: null, is_fast: true,
      is_imported: false, course_type_id: 2, side_dishes: ['rizs'], servings: 6, image_path: null,
      recipe_ingredients: [{ quantity: 0.5, unit_code: 'l', name: 'tej', note: null }],
    });
    expect(form.servings).toBe('6');
    expect(form.ingredients[0]).toEqual({ quantity: '½', unit_code: 'l', name: 'tej', note: '' });
    expect(recipeFormSchema.safeParse(form).success).toBe(true);
  });
});

describe('normalizeSideDish', () => {
  it('trims and lowercases', () => {
    expect(normalizeSideDish('  Rizs ')).toBe('rizs');
  });
});
