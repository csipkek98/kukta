import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { supabase } from '@/lib/supabase';

export type AdminUser = {
  user_id: string;
  email: string | null;
  display_name: string | null;
  is_read_only: boolean;
  can_invite: boolean;
  is_admin: boolean;
};

/** Every account with its permissions (the database refuses anyone but an admin). */
export function useAdminUsers(enabled: boolean) {
  return useQuery({
    queryKey: ['admin_users'],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_list_users');
      if (error) throw error;
      return data;
    },
  });
}

export function useSetPermissions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (user: AdminUser) => {
      const { error } = await supabase.rpc('admin_set_permissions', {
        p_user_id: user.user_id,
        p_is_read_only: user.is_read_only,
        p_can_invite: user.can_invite,
        p_is_admin: user.is_admin,
      });
      if (error) throw error;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['admin_users'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
  });
}
