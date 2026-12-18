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

/** The suggested side dishes, in the order the admin keeps them. */
export function useSideDishPresets() {
  return useQuery({
    queryKey: ['side_dish_presets'],
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('side_dish_presets')
        .select('name')
        .order('sort_order');
      if (error) throw error;
      return data.map((row) => row.name);
    },
  });
}

export function useAddSideDishPreset() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => {
      const { error } = await supabase.rpc('admin_add_side_dish', { p_name: name });
      if (error) throw error;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['side_dish_presets'] }),
  });
}

export function useDeleteSideDishPreset() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => {
      const { error } = await supabase.rpc('admin_delete_side_dish', { p_name: name });
      if (error) throw error;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['side_dish_presets'] }),
  });
}

/** The suggested units (codes), in the order the admin keeps them. */
export function useUnitCodes() {
  return useQuery({
    queryKey: ['units'],
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from('units').select('code').order('sort_order');
      if (error) throw error;
      return data.map((row) => row.code);
    },
  });
}

export function useAddUnit() {
  const queryClient = useQueryClient();
  const { reload } = useI18n();
  return useMutation({
    mutationFn: async (label: string) => {
      const { error } = await supabase.rpc('admin_add_unit', { p_label: label });
      if (error) throw error;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['units'] });
      reload(); // the new unit's label is an interface text
    },
  });
}

export function useDeleteUnit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (code: string) => {
      const { error } = await supabase.rpc('admin_delete_unit', { p_code: code });
      if (error) throw error;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['units'] }),
  });
}

export type UnivRow ={ key: string; lang: string; text: string };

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
