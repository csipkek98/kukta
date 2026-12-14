import { createContext, use, useMemo, useState, type ReactNode } from 'react';

import { useCookbooks, useProfile } from './use-cookbooks';

type Cookbook = NonNullable<ReturnType<typeof useCookbooks>['data']>[number];

type ActiveCookbookState = {
  cookbook: Cookbook | null;
  cookbooks: Cookbook[];
  setCookbookId: (id: string) => void;
  isPending: boolean;
  error: Error | null;
};

const ActiveCookbookContext = createContext<ActiveCookbookState | null>(null);

/**
 * The cookbook the recipe list shows. Resolution order:
 * 1. the one picked during this session
 * 2. the profile's default cookbook
 * 3. the first cookbook the user is a member of
 */
export function ActiveCookbookProvider({ children }: { children: ReactNode }) {
  const cookbooks = useCookbooks();
  const profile = useProfile();
  const [pickedId, setCookbookId] = useState<string | null>(null);

  const value = useMemo<ActiveCookbookState>(() => {
    const list = cookbooks.data ?? [];
    const byId = (id: string | null | undefined) => list.find((c) => c.id === id);
    const cookbook =
      byId(pickedId) ?? byId(profile.data?.default_cookbook_id) ?? list[0] ?? null;
    return {
      cookbook,
      cookbooks: list,
      setCookbookId,
      isPending: cookbooks.isPending || profile.isPending,
      error: cookbooks.error ?? profile.error,
    };
  }, [cookbooks.data, cookbooks.isPending, cookbooks.error, profile.data, profile.isPending, profile.error, pickedId]);

  return <ActiveCookbookContext value={value}>{children}</ActiveCookbookContext>;
}

export function useActiveCookbook() {
  const context = use(ActiveCookbookContext);
  if (!context) throw new Error('useActiveCookbook must be used inside ActiveCookbookProvider');
  return context;
}
