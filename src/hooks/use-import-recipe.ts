import { useMutation } from '@tanstack/react-query';

import { emptyIngredient, type RecipeFormValues } from '@/lib/recipe-form';
import { formatQuantity } from '@/lib/format';
import { supabase } from '@/lib/supabase';

/** What the import-recipe function returns for a recipe page. */
type ImportedRecipe = {
  name: string;
  description: string;
  instructions: string;
  servings: number | null;
  source_url: string;
  image_base64: string | null;
  ingredients: { quantity: number | null; unit_code: string | null; name: string; note: string }[];
};

/** The form values of a freshly imported recipe; the original link opens the description. */
export function importedToForm(imported: ImportedRecipe, cookbookId: string): RecipeFormValues {
  const description = [imported.source_url, imported.description].filter(Boolean).join('\n\n');
  return {
    name: imported.name,
    cookbook_id: cookbookId,
    description,
    instructions: imported.instructions,
    is_fast: false,
    is_imported: true,
    course_type_id: null,
    side_dishes: [],
    servings: imported.servings != null ? String(imported.servings) : '',
    ingredients: imported.ingredients.length
      ? imported.ingredients.map((i) => ({
          quantity: formatQuantity(i.quantity),
          unit_code: i.unit_code,
          name: i.name,
          note: i.note,
        }))
      : [emptyIngredient()],
    image_path: null,
    // The photo is uploaded together with the recipe, like one picked from the gallery.
    new_image: imported.image_base64
      ? { uri: `data:image/jpeg;base64,${imported.image_base64}`, base64: imported.image_base64 }
      : null,
  };
}

/** Reads a recipe from a web page; the user reviews the result in the form before saving. */
export function useImportRecipe() {
  return useMutation({
    mutationFn: async ({ url, cookbookId }: { url: string; cookbookId: string }) => {
      const { data, error } = await supabase.functions.invoke<ImportedRecipe>('import-recipe', {
        body: { url },
      });
      if (error) throw error;
      return importedToForm(data!, cookbookId);
    },
  });
}

/** The univ key that explains a failed import. */
export function importErrorKey(error: unknown) {
  const status = (error as { context?: { status?: number } } | null)?.context?.status;
  if (status === 422) return 'recipe.import_no_recipe';
  if (status === 400) return 'recipe.import_unsupported';
  return 'recipe.import_failed';
}
