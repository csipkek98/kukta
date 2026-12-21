import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

/** Cookbooks the signed-in user is a member of, with their role (a read-only account is only ever a viewer). */
export function useCookbooks() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const readOnly = useIsReadOnly();

  return useQuery({
    queryKey: ['cookbooks', userId],
    enabled: !!userId,
    select: (cookbooks) => (readOnly ? cookbooks.map((c) => ({ ...c, role: 'viewer' })) : cookbooks),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cookbooks')
        .select('id, name, cookbook_members!inner(role)')
        .eq('cookbook_members.user_id', userId!)
        .order('name');
      if (error) throw error;
      return data.map(({ cookbook_members, ...cookbook }) => ({
        ...cookbook,
        role: cookbook_members[0]?.role ?? 'viewer',
      }));
    },
  });
}

/** The signed-in user's profile row. */
export function useProfile() {
  const { session } = useAuth();
  const userId = session?.user.id;

  return useQuery({
    queryKey: ['profile', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('user_id, email, display_name, default_cookbook_id, nickname_chosen, language, theme, color_mode, is_read_only, can_invite, is_admin')
        .eq('user_id', userId!)
        .single();
      if (error) throw error;
      return data;
    },
  });
}

/** True for a read-only account: the app hides everything that writes (the database refuses it anyway). */
export function useIsReadOnly() {
  return useProfile().data?.is_read_only ?? false;
}

/** False for a read-only account and for one with can_invite = false: the app hides every invite control (the database refuses it anyway). */
export function useCanInvite() {
  const profile = useProfile().data;
  return !!profile && !profile.is_read_only && profile.can_invite;
}

/** True for an admin: the app shows the user-management screen (the database refuses everybody else). */
export function useIsAdmin() {
  return useProfile().data?.is_admin ?? false;
}
