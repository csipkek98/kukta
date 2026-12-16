import { useEffect } from 'react';

import AppTabs from '@/components/app-tabs';
import { InvitePopup } from '@/components/invite-popup';
import { ActiveCookbookProvider } from '@/hooks/use-active-cookbook';
import { useProfile } from '@/hooks/use-cookbooks';
import { useI18n } from '@/i18n/i18n';

// Landing tab: without an anchor the tabs open on the first route alphabetically (cart).
export const unstable_settings = { anchor: 'recipes' };

export default function TabsLayout() {
  return (
    <ActiveCookbookProvider>
      <ProfileLanguageSync />
      <AppTabs />
      <InvitePopup />
    </ActiveCookbookProvider>
  );
}

/** Applies the language saved in the profile after sign-in (Hungarian until then). */
function ProfileLanguageSync() {
  const profile = useProfile();
  const { language, setLanguage } = useI18n();
  const saved = profile.data?.language;

  useEffect(() => {
    if (saved && saved !== language) setLanguage(saved);
    // Only react to the stored value changing; a local switch saves to the profile itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved]);

  return null;
}
