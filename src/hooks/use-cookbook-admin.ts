import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

export type Role = 'owner' | 'editor' | 'viewer';
export const ROLES: Role[] = ['owner', 'editor', 'viewer'];
export const INVITE_ROLES: Role[] = ['editor', 'viewer'];

/** Postgres error code from a Supabase error, if any. */
export function errorCode(error: unknown): string | undefined {
  return typeof error === 'object' && error && 'code' in error ? String(error.code) : undefined;
}

function refreshCookbooks(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: ['cookbooks'] });
  queryClient.invalidateQueries({ queryKey: ['profile'] });
  queryClient.invalidateQueries({ queryKey: ['cookbook'] });
  queryClient.invalidateQueries({ queryKey: ['recipes'] });
}

// --- Profile -----------------------------------------------------------------

export function useUpdateProfile() {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (changes: {
      default_cookbook_id?: string | null;
      language?: string;
      theme?: string;
      color_mode?: string;
      display_name?: string;
      nickname_chosen?: boolean;
    }) => {
      const { error } = await supabase.from('profiles').update(changes).eq('user_id', session!.user.id);
      if (error) throw error;
    },
    onSuccess: (_data, changes) => {
      // The nickname is also shown in member lists and next to comments.
      if (changes.display_name !== undefined) {
        queryClient.invalidateQueries({ queryKey: ['cookbook'] });
        queryClient.invalidateQueries({ queryKey: ['comments'] });
      }
      return queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
  });
}

/** Languages that have interface texts (every language has an app.name row). */
export function useLanguages() {
  return useQuery({
    queryKey: ['languages'],
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase.from('univ').select('lang').eq('key', 'app.name');
      if (error) throw error;
      return data.map((row) => row.lang).sort();
    },
  });
}

// --- Invites addressed to me -------------------------------------------------

export function useMyInvites() {
  const { session } = useAuth();
  return useQuery({
    queryKey: ['my_invites', session?.user.id],
    enabled: !!session,
    // Poll so that a new invite reaches a user who already has the app open.
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('my_pending_invites');
      if (error) throw error;
      return data;
    },
  });
}

export function useAnswerInvite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, accept }: { id: string; accept: boolean }) => {
      if (accept) {
        const { error } = await supabase.rpc('accept_invite', { p_invite_id: id });
        if (error) throw error;
      } else {
        const { error } = await supabase.from('cookbook_invites').delete().eq('id', id);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my_invites'] });
      refreshCookbooks(queryClient);
    },
  });
}

// --- Cookbooks ---------------------------------------------------------------

export function useCreateCookbook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => {
      const { data, error } = await supabase.rpc('create_cookbook', { p_name: name.trim() });
      if (error) throw error;
      return data;
    },
    onSuccess: () => refreshCookbooks(queryClient),
  });
}

export function useRenameCookbook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      const { error, count } = await supabase
        .from('cookbooks')
        .update({ name: name.trim() }, { count: 'exact' })
        .eq('id', id);
      if (error) throw error;
      if (count === 0) throw new Error('Not allowed');
    },
    onSuccess: () => refreshCookbooks(queryClient),
  });
}

export function useDeleteCookbook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error, count } = await supabase.from('cookbooks').delete({ count: 'exact' }).eq('id', id);
      if (error) throw error;
      if (count === 0) throw new Error('Not allowed');
    },
    onSuccess: () => refreshCookbooks(queryClient),
  });
}

/** One cookbook with its recipe count, members (with profile info) and open invites. */
export function useCookbookDetail(id: string | undefined) {
  return useQuery({
    queryKey: ['cookbook', id],
    enabled: !!id,
    queryFn: async () => {
      const [cookbook, members, recipes] = await Promise.all([
        supabase.from('cookbooks').select('id, name, is_personal').eq('id', id!).maybeSingle(),
        supabase.from('cookbook_members').select('user_id, role, created_at').eq('cookbook_id', id!).order('created_at'),
        supabase.from('recipes').select('id', { count: 'exact', head: true }).eq('cookbook_id', id!),
      ]);
      if (cookbook.error) throw cookbook.error;
      if (members.error) throw members.error;
      if (recipes.error) throw recipes.error;
      if (!cookbook.data) return null;

      const userIds = members.data.map((m) => m.user_id);
      const profiles = await supabase
        .from('profiles')
        .select('user_id, email, display_name')
        .in('user_id', userIds);
      if (profiles.error) throw profiles.error;
      const byId = new Map(profiles.data.map((p) => [p.user_id, p]));

      return {
        ...cookbook.data,
        recipeCount: recipes.count ?? 0,
        members: members.data.map((m) => ({
          ...m,
          role: m.role as Role,
          email: byId.get(m.user_id)?.email ?? null,
          display_name: byId.get(m.user_id)?.display_name ?? null,
        })),
      };
    },
  });
}

/** Open invites of a cookbook (only owners can read them; others get an empty list). */
export function useCookbookInvites(id: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ['cookbook', id, 'invites'],
    enabled: !!id && enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cookbook_invites')
        .select('id, email, role, created_at')
        .eq('cookbook_id', id!)
        .is('accepted_at', null)
        .order('created_at');
      if (error) throw error;
      return data;
    },
  });
}

/** Registered users who can be invited to the cookbook (empty for non-owners). */
export function useInvitableUsers(id: string) {
  return useQuery({
    queryKey: ['cookbook', id, 'invitable'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('invitable_users', { p_cookbook_id: id });
      if (error) throw error;
      return data;
    },
  });
}

// --- Members and invites (owner actions) -------------------------------------

export function useInvite() {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ cookbookId, email, role }: { cookbookId: string; email: string; role: Role }) => {
      const { error } = await supabase.from('cookbook_invites').insert({
        cookbook_id: cookbookId,
        email: email.trim().toLowerCase(),
        role,
        invited_by: session!.user.id,
      });
      if (error) throw error;
    },
    onSuccess: (_d, { cookbookId }) => queryClient.invalidateQueries({ queryKey: ['cookbook', cookbookId] }),
  });
}

export function useCancelInvite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ inviteId }: { inviteId: string; cookbookId: string }) => {
      const { error } = await supabase.from('cookbook_invites').delete().eq('id', inviteId);
      if (error) throw error;
    },
    onSuccess: (_d, { cookbookId }) => queryClient.invalidateQueries({ queryKey: ['cookbook', cookbookId] }),
  });
}

export function useSetMemberRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ cookbookId, userId, role }: { cookbookId: string; userId: string; role: Role }) => {
      const { error, count } = await supabase
        .from('cookbook_members')
        .update({ role }, { count: 'exact' })
        .eq('cookbook_id', cookbookId)
        .eq('user_id', userId);
      if (error) throw error;
      if (count === 0) throw new Error('Not allowed');
    },
    onSuccess: () => refreshCookbooks(queryClient),
  });
}

/** Remove a member, or leave the cookbook when userId is the caller. */
export function useRemoveMember() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ cookbookId, userId }: { cookbookId: string; userId: string }) => {
      const { error, count } = await supabase
        .from('cookbook_members')
        .delete({ count: 'exact' })
        .eq('cookbook_id', cookbookId)
        .eq('user_id', userId);
      if (error) throw error;
      if (count === 0) throw new Error('Not allowed');
    },
    onSuccess: () => refreshCookbooks(queryClient),
  });
}
