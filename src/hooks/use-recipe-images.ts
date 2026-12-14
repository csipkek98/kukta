import { useQuery } from '@tanstack/react-query';

import { signedImageUrls } from '@/lib/recipe-image';

const VALID_SECONDS = 60 * 60;
const NONE: Record<string, string> = {};

/** Signed URLs for the given photo paths, refreshed before they expire. */
export function useRecipeImageUrls(paths: string[]) {
  const query = useQuery({
    queryKey: ['recipe-images', paths],
    enabled: paths.length > 0,
    staleTime: (VALID_SECONDS - 10 * 60) * 1000,
    gcTime: (VALID_SECONDS - 10 * 60) * 1000,
    refetchInterval: (VALID_SECONDS - 10 * 60) * 1000,
    queryFn: () => signedImageUrls(paths, VALID_SECONDS),
  });
  return query.data ?? NONE;
}
