import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { useT } from '@/i18n/i18n';
import { supabase } from '@/lib/supabase';

/** Course types with their univ labels, in display order. */
export function useCourseTypes() {
  const t = useT();
  const query = useQuery({
    queryKey: ['course_types'],
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('course_types')
        .select('id, code, sort_order')
        .order('sort_order');
      if (error) throw error;
      return data;
    },
  });

  const courseTypes = useMemo(
    () => (query.data ?? []).map((c) => ({ ...c, label: t(`course.${c.code}`) })),
    [query.data, t],
  );
  const labelOf = (id: number | null | undefined) =>
    courseTypes.find((c) => c.id === id)?.label ?? null;

  return { courseTypes, labelOf, isPending: query.isPending };
}
