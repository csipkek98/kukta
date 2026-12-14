import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

/** Cookbooks the signed-in user is a member of, with their role. */
export function useCookbooks() {
  const { session } = useAuth();
  const userId = session?.user.id;

  return useQuery({
    queryKey: ['cookbooks', userId],
    enabled: !!userId,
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
        .select('user_id, email, display_name, default_cookbook_id, language')
        .eq('user_id', userId!)
        .single();
      if (error) throw error;
      return data;
    },
  });
}
