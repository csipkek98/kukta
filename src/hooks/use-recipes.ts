import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { formToPayload, type RecipeFormValues } from '@/lib/recipe-form';
import { removeRecipeImage, uploadRecipeImage } from '@/lib/recipe-image';
import { supabase } from '@/lib/supabase';

export const PAGE_SIZES = [5, 10, 25, 50] as const;
export type PageSize = (typeof PAGE_SIZES)[number];
export type Speed = 'fast' | 'slow' | null;
/** Own recipes, recipes imported from a web page, or both (null). */
export type Source = 'own' | 'imported' | null;

export type SortColumn = 'name' | 'cookbook' | 'course_type' | 'speed' | 'side_dishes' | 'source';
export type RecipeSort = { column: SortColumn; ascending: boolean };

export type RecipeListParams = {
  /** The cookbooks to list: the active one, or all the user is a member of. */
  cookbookIds: string[];
  search: string;
  speed: Speed;
  source: Source;
  courseTypeId: number | null;
  page: number; // 0-based
  pageSize: PageSize;
  sort: RecipeSort;
};

/**
 * What PostgREST orders by for each column. Course types follow their menu order,
 * not the alphabet. `is_fast` is reversed so that ascending starts with "Gyors".
 */
const SORT_KEYS: Record<SortColumn, { key: string; reversed?: boolean }> = {
  name: { key: 'name' },
  cookbook: { key: 'cookbooks(name)' },
  course_type: { key: 'course_types(sort_order)' },
  speed: { key: 'is_fast', reversed: true },
  side_dishes: { key: 'side_dishes' },
  source: { key: 'is_imported' },
};

/**
 * Builds a PostgREST-safe "contains" pattern for ilike inside .or():
 * escapes the ilike wildcards (% _ \) and quotes the value so commas,
 * dots and parentheses in the search text cannot break the filter syntax.
 */
export function containsPattern(text: string) {
  const escapedLike = text.replace(/[\\%_]/g, '\\$&');
  return `"%${escapedLike.replace(/[\\"]/g, '\\$&')}%"`;
}

export function useRecipeList(params: RecipeListParams) {
  const { cookbookIds, search, speed, source, courseTypeId, page, pageSize, sort } = params;

  return useQuery({
    queryKey: ['recipes', 'list', params],
    enabled: cookbookIds.length > 0,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      let query = supabase
        .from('recipes')
        .select(
          'id, cookbook_id, name, description, is_fast, is_imported, course_type_id, side_dishes, image_path, cookbooks(name), course_types(sort_order)',
          { count: 'exact' },
        )
        .in('cookbook_id', cookbookIds);

      const text = search.trim();
      if (text) {
        const pattern = containsPattern(text);
        query = query.or(`name.ilike.${pattern},description.ilike.${pattern}`);
      }
      if (speed) query = query.eq('is_fast', speed === 'fast');
      if (source) query = query.eq('is_imported', source === 'imported');
      if (courseTypeId != null) query = query.eq('course_type_id', courseTypeId);

      const from = page * pageSize;
      const { key, reversed = false } = SORT_KEYS[sort.column];
      query = query.order(key, { ascending: sort.ascending !== reversed, nullsFirst: false });
      // Equal values are listed by name; the id keeps paging stable.
      if (sort.column !== 'name') query = query.order('name');

      const { data, count, error } = await query
        .order('id')
        .range(from, from + pageSize - 1);
      if (error) throw error;
      return { rows: data, count: count ?? 0 };
    },
  });
}

export type RecipeListRow = NonNullable<ReturnType<typeof useRecipeList>['data']>['rows'][number];

/**
 * Insert (no id) or update a recipe with its ingredients; resolves to the recipe id.
 * A newly chosen photo is uploaded first; `previousImagePath` is removed once unused.
 */
export function useSaveRecipe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      values,
      id,
      previousImagePath,
    }: {
      values: RecipeFormValues;
      id?: string;
      previousImagePath?: string | null;
    }) => {
      const uploaded = values.new_image ? await uploadRecipeImage(values.cookbook_id, values.new_image) : null;
      const image_path = uploaded ?? values.image_path;
      const { data, error } = await supabase.rpc('save_recipe', formToPayload({ ...values, image_path }, id));
      if (error) {
        if (uploaded) await removeRecipeImage(uploaded);
        throw error;
      }
      if (previousImagePath && previousImagePath !== image_path) await removeRecipeImage(previousImagePath);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
      queryClient.invalidateQueries({ queryKey: ['side_dish_options'] });
      // The cart holds a copy of the recipe, which the database refreshes on save.
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });
}

export function useDeleteRecipe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.from('recipes').delete().eq('id', id).select('image_path');
      if (error) throw error;
      // RLS hides rows the user may not delete instead of raising an error.
      if (data.length === 0) throw new Error('Recipe not deleted');
      if (data[0].image_path) await removeRecipeImage(data[0].image_path);
    },
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: ['recipes', 'detail', id] });
      queryClient.invalidateQueries({ queryKey: ['recipes', 'list'] });
      queryClient.invalidateQueries({ queryKey: ['side_dish_options'] });
    },
  });
}

export function useRecipe(id: string | undefined) {
  return useQuery({
    queryKey: ['recipes', 'detail', id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('recipes')
        .select('*, cookbooks(id, name), recipe_ingredients(*)')
        .eq('id', id!)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const ingredients = [...data.recipe_ingredients].sort((a, b) => a.position - b.position);
      return { ...data, recipe_ingredients: ingredients };
    },
  });
}
