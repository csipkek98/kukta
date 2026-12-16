import { z } from 'zod';

import { formatQuantity, parseQuantity } from './format';

// Error messages are univ keys; the form shows them through t().

const blank = (s: string) => s.trim() === '';

export const ingredientSchema = z
  .object({
    quantity: z.string().refine((s) => blank(s) || parseQuantity(s) !== null, {
      message: 'recipe.quantity_invalid',
    }),
    unit_code: z.string().nullable(),
    name: z.string(),
    note: z.string(),
  })
  // A row with any content needs a name; completely empty rows are dropped on save.
  .refine((i) => !blank(i.name) || (blank(i.quantity) && !i.unit_code && blank(i.note)), {
    message: 'recipe.ingredient_name_required',
    path: ['name'],
  });

export const recipeFormSchema = z.object({
  name: z.string().refine((s) => !blank(s), { message: 'recipe.name_required' }),
  cookbook_id: z.string().refine((s) => !blank(s), { message: 'recipe.cookbook_required' }),
  description: z.string(),
  instructions: z.string(),
  is_fast: z.boolean(),
  // Read from a web page (see use-import-recipe); kept when the recipe is edited.
  is_imported: z.boolean(),
  course_type_id: z.number().nullable(),
  side_dishes: z.array(z.string()),
  servings: z.string().refine((s) => blank(s) || /^[1-9]\d{0,3}$/.test(s.trim()), {
    message: 'recipe.servings_invalid',
  }),
  ingredients: z.array(ingredientSchema),
  image_path: z.string().nullable(),
  // Chosen but not uploaded yet; it replaces image_path on save.
  new_image: z.object({ uri: z.string(), base64: z.string() }).nullable(),
});

export type RecipeFormValues = z.infer<typeof recipeFormSchema>;
export type IngredientFormValues = RecipeFormValues['ingredients'][number];

export const emptyIngredient = (): IngredientFormValues => ({
  quantity: '',
  unit_code: null,
  name: '',
  note: '',
});

export function emptyRecipe(cookbookId: string): RecipeFormValues {
  return {
    name: '',
    cookbook_id: cookbookId,
    description: '',
    instructions: '',
    is_fast: false,
    is_imported: false,
    course_type_id: null,
    side_dishes: [],
    servings: '',
    ingredients: [emptyIngredient()],
    image_path: null,
    new_image: null,
  };
}

type StoredRecipe = {
  name: string;
  cookbook_id: string;
  description: string | null;
  instructions: string | null;
  is_fast: boolean;
  is_imported: boolean;
  course_type_id: number | null;
  side_dishes: string[];
  servings: number | null;
  image_path: string | null;
  recipe_ingredients: {
    quantity: number | null;
    unit_code: string | null;
    name: string;
    note: string | null;
  }[];
};

export function recipeToForm(recipe: StoredRecipe): RecipeFormValues {
  return {
    name: recipe.name,
    cookbook_id: recipe.cookbook_id,
    description: recipe.description ?? '',
    instructions: recipe.instructions ?? '',
    is_fast: recipe.is_fast,
    is_imported: recipe.is_imported,
    course_type_id: recipe.course_type_id,
    side_dishes: recipe.side_dishes,
    servings: recipe.servings != null ? String(recipe.servings) : '',
    ingredients: recipe.recipe_ingredients.map((i) => ({
      quantity: formatQuantity(i.quantity),
      unit_code: i.unit_code,
      name: i.name,
      note: i.note ?? '',
    })),
    image_path: recipe.image_path,
    new_image: null,
  };
}

/** Arguments for the save_recipe RPC. */
export function formToPayload(values: RecipeFormValues, id?: string) {
  return {
    p_recipe: {
      ...(id ? { id } : {}),
      cookbook_id: values.cookbook_id,
      name: values.name.trim(),
      description: values.description.trim(),
      instructions: values.instructions.trim(),
      is_fast: values.is_fast,
      is_imported: values.is_imported,
      course_type_id: values.course_type_id,
      side_dishes: values.side_dishes,
      servings: blank(values.servings) ? null : Number(values.servings.trim()),
      image_path: values.image_path,
    },
    p_ingredients: values.ingredients
      .filter((i) => !blank(i.name))
      .map((i) => ({
        quantity: parseQuantity(i.quantity),
        unit_code: i.unit_code,
        name: i.name.trim(),
        note: i.note.trim(),
      })),
  };
}

/** Same normalisation as the database trigger, so chips match what gets stored. */
export function normalizeSideDish(input: string) {
  return input.trim().toLowerCase();
}
