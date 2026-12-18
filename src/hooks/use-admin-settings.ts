import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useI18n } from '@/i18n/i18n';
import { supabase } from '@/lib/supabase';

/** The size and quantity limits (readable by every signed-in user, changed by admins only). */
export function useLimits(enabled: boolean) {
  return useQuery({
    queryKey: ['app_limits'],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase.from('app_limits').select('key, value').order('key');
      if (error) throw error;
      return data;
    },
  });
}

export function useSetLimit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ key, value }: { key: string; value: number }) => {
      const { error } = await supabase.rpc('admin_set_limit', { p_key: key, p_value: value });
      if (error) throw error;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['app_limits'] }),
  });
}

export type UnivRow = { key: string; lang: string; text: string };

/** Every interface text (all languages), for the admin text editor. */
export function useAllUniv(enabled: boolean) {
  return useQuery({
    queryKey: ['admin_univ'],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('univ')
        .select('key, lang, text')
        .order('key')
        .limit(5000);
      if (error) throw error;
      return data as UnivRow[];
    },
  });
}

export function useSetUniv() {
  const queryClient = useQueryClient();
  const { reload } = useI18n();
  return useMutation({
    mutationFn: async ({ key, lang, text }: UnivRow) => {
      const { error } = await supabase.rpc('admin_set_univ', { p_key: key, p_lang: lang, p_text: text });
      if (error) throw error;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['admin_univ'] });
      reload();
    },
  });
}
