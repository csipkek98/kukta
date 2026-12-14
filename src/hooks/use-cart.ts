import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { mergeItems } from '@/lib/cart';
import { supabase } from '@/lib/supabase';

const CART_KEY = ['cart'];

async function fetchCart() {
  const { data, error } = await supabase
    .from('cart_recipes')
    .select('id, recipe_id, name, cart_items(id, position, quantity, unit_code, name, note, checked)')
    .order('created_at')
    .order('id');
  if (error) throw error;
  return data.map((recipe) => ({
    ...recipe,
    cart_items: [...recipe.cart_items].sort((a, b) => a.position - b.position),
  }));
}

export type CartRecipe = Awaited<ReturnType<typeof fetchCart>>[number];

/** The signed-in user's cart, oldest recipe first. */
export function useCart() {
  return useQuery({ queryKey: CART_KEY, queryFn: fetchCart });
}

/** How many shopping list lines are still to be bought (the tab badge). */
export function useCartRemaining() {
  const items = useCart().data?.flatMap((recipe) => recipe.cart_items) ?? [];
  return mergeItems(items.filter((item) => !item.checked)).length;
}

/** Copies a recipe and its ingredients into the cart. */
export function useAddToCart() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (recipeId: string) => {
      const { error } = await supabase.rpc('add_to_cart', { p_recipe_id: recipeId });
      if (error) throw error;
    },
    // Returned, so the button stays busy until the cart shows the recipe.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CART_KEY }),
  });
}

/** Ticks or unticks cart items. The screen changes at once and rolls back if saving fails. */
export function useSetChecked() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: CART_KEY,
    mutationFn: async ({ ids, checked }: { ids: string[]; checked: boolean }) => {
      const { error } = await supabase.from('cart_items').update({ checked }).in('id', ids);
      if (error) throw error;
    },
    onMutate: async ({ ids, checked }) => {
      await queryClient.cancelQueries({ queryKey: CART_KEY });
      const previous = queryClient.getQueryData<CartRecipe[]>(CART_KEY);
      queryClient.setQueryData<CartRecipe[]>(CART_KEY, (cart) =>
        cart?.map((recipe) => ({
          ...recipe,
          cart_items: recipe.cart_items.map((item) =>
            ids.includes(item.id) ? { ...item, checked } : item,
          ),
        })),
      );
      return { previous };
    },
    onError: (_error, _variables, context) => queryClient.setQueryData(CART_KEY, context?.previous),
    onSettled: () => {
      // Refetching while another tick is still being saved would undo it on screen.
      if (queryClient.isMutating({ mutationKey: CART_KEY }) === 1) {
        queryClient.invalidateQueries({ queryKey: CART_KEY });
      }
    },
  });
}

/** Removes one recipe from the cart, or empties the cart when no id is given. */
export function useRemoveFromCart() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (cartRecipeId?: string) => {
      const remove = supabase.from('cart_recipes').delete();
      // PostgREST refuses a delete without a filter; RLS limits both to the user's own cart.
      const { error } = await (cartRecipeId
        ? remove.eq('id', cartRecipeId)
        : remove.not('id', 'is', null));
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CART_KEY }),
  });
}
