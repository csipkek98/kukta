import { useMutation, useQuery } from '@tanstack/react-query';
import { useRef } from 'react';

import type { Source, Speed } from '@/hooks/use-recipes';
import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

type RecipeRow = Database['public']['Tables']['recipes']['Row'];
type IngredientRow = Database['public']['Tables']['recipe_ingredients']['Row'];
export type RandomRecipe = RecipeRow & { ingredients: IngredientRow[] };

export const MENU_MIN = 1;
export const MENU_MAX = 20;

/** Random menu: `count` recipes from a cookbook, optionally only fast or only slow ones, and only of the given course types. */
export function useGenerateMenu() {
  return useMutation({
    mutationFn: async ({
      cookbookId,
      count,
      speed,
      courseTypeIds,
    }: {
      cookbookId: string;
      count: number;
      speed: Speed;
      courseTypeIds: number[];
    }) => {
      const { data, error } = await supabase.rpc('generate_menu', {
        p_cookbook_id: cookbookId,
        p_count: count,
        p_speed: speed ?? undefined,
        p_course_type_ids: courseTypeIds.length > 0 ? courseTypeIds : undefined,
      });
      if (error) throw error;
      return data;
    },
  });
}

export type RandomFilters = {
  cookbookId: string;
  speed: Speed;
  source: Source;
  courseTypeId: number | null;
  sideDish: string | null;
};

/**
 * One random recipe with its ingredients, or null when nothing matches.
 * No recipe comes back until every matching one has been shown.
 */
export function useRandomRecipe() {
  // Recipes already shown in the current round.
  const shown = useRef(new Set<string>());

  return useMutation({
    mutationFn: async ({ filters, previousId }: { filters: RandomFilters; previousId?: string }) => {
      const pick = async (exclude: string[]) => {
        const { data, error } = await supabase.rpc('random_recipe', {
          p_cookbook_id: filters.cookbookId,
          p_is_fast: filters.speed == null ? undefined : filters.speed === 'fast',
          p_course_type_id: filters.courseTypeId ?? undefined,
          p_side_dish: filters.sideDish ?? undefined,
          p_imported: filters.source == null ? undefined : filters.source === 'imported',
          p_exclude: exclude,
        });
        if (error) throw error;
        return data as unknown as RandomRecipe | null;
      };

      let result = await pick([...shown.current]);
      if (!result && shown.current.size > 0) {
        // All matching recipes have been shown: start a new round, not with the one on screen.
        shown.current.clear();
        result = await pick(previousId ? [previousId] : []);
        // It is the only match.
        if (!result && previousId) result = await pick([]);
      }
      if (result) shown.current.add(result.id);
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
