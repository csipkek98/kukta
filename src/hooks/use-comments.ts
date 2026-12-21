import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { supabase } from '@/lib/supabase';

const key = (recipeId: string) => ['comments', recipeId];

/** A recipe's comments and replies with the authors' nicknames and votes, oldest first. */
export function useComments(recipeId: string) {
  return useQuery({
    queryKey: key(recipeId),
    queryFn: async () => {
      const { data, error } = await supabase.rpc('list_recipe_comments', { p_recipe_id: recipeId });
      if (error) throw error;
      return data;
    },
  });
}

export type RecipeComment = NonNullable<ReturnType<typeof useComments>['data']>[number];

/** A new comment, or a reply when parentId is given. */
export function useAddComment(recipeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ body, parentId }: { body: string; parentId?: string }) => {
      const { error } = await supabase
        .from('recipe_comments')
        .insert({ recipe_id: recipeId, body, parent_id: parentId });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key(recipeId) }),
  });
}

/** Marks a comment as helpful, or takes the mark back. */
export function useVoteComment(recipeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, vote }: { id: string; vote: boolean }) => {
      const votes = supabase.from('recipe_comment_votes');
      // RLS limits the delete to the user's own vote.
      const { error } = await (vote ? votes.insert({ comment_id: id }) : votes.delete().eq('comment_id', id));
      // 23505: already voted (e.g. on another device), which is what was asked for.
      if (error && error.code !== '23505') throw error;
    },
    // Returned, so the button stays busy until the new count is shown.
    onSettled: () => queryClient.invalidateQueries({ queryKey: key(recipeId) }),
  });
}

export function useDeleteComment(recipeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('recipe_comments').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key(recipeId) }),
  });
}
