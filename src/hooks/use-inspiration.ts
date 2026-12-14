import { useMutation, useQuery } from '@tanstack/react-query';

import type { Speed } from '@/hooks/use-recipes';
import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

type RecipeRow = Database['public']['Tables']['recipes']['Row'];
type IngredientRow = Database['public']['Tables']['recipe_ingredients']['Row'];
export type RandomRecipe = RecipeRow & { ingredients: IngredientRow[] };

export const MENU_MIN = 1;
export const MENU_MAX = 20;

/** Random menu: `count` recipes from a cookbook, optionally only fast or only slow ones. */
export function useGenerateMenu() {
  return useMutation({
    mutationFn: async ({ cookbookId, count, speed }: { cookbookId: string; count: number; speed: Speed }) => {
      const { data, error } = await supabase.rpc('generate_menu', {
        p_cookbook_id: cookbookId,
        p_count: count,
        p_speed: speed ?? undefined,
      });
      if (error) throw error;
      return data;
    },
  });
}

export type RandomFilters = {
  cookbookId: string;
  speed: Speed;
  courseTypeId: number | null;
  sideDish: string | null;
};

/**
 * One random recipe with its ingredients, or null when nothing matches.
 * Tries a few times to avoid returning the recipe shown just before.
 */
export function useRandomRecipe() {
  return useMutation({
    mutationFn: async ({ filters, previousId }: { filters: RandomFilters; previousId?: string }) => {
      let result: RandomRecipe | null = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        const { data, error } = await supabase.rpc('random_recipe', {
          p_cookbook_id: filters.cookbookId,
          p_is_fast: filters.speed == null ? undefined : filters.speed === 'fast',
          p_course_type_id: filters.courseTypeId ?? undefined,
          p_side_dish: filters.sideDish ?? undefined,
        });
        if (error) throw error;
        result = data as unknown as RandomRecipe | null;
        if (!result || result.id !== previousId) break;
      }
      return result;
    },
  });
}

/** Side dishes used in a cookbook (for the random recipe filter). */
export function useSideDishOptions(cookbookId: string | undefined) {
  return useQuery({
    queryKey: ['side_dish_options', cookbookId],
    enabled: !!cookbookId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('side_dish_options', { p_cookbook_id: cookbookId! });
      if (error) throw error;
      return data;
    },
  });
}
