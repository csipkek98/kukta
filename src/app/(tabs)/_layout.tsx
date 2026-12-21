import { useEffect } from 'react';

import AppTabs from '@/components/app-tabs';
import { InvitePopup } from '@/components/invite-popup';
import { NicknamePopup } from '@/components/nickname-popup';
import { UpdatePopup } from '@/components/update-popup';
import { ActiveCookbookProvider } from '@/hooks/use-active-cookbook';
import { useProfile } from '@/hooks/use-cookbooks';
import { useI18n } from '@/i18n/i18n';
import { useAppearance, isColorMode } from '@/lib/appearance';
import { isThemeId } from '@/lib/theme';

// Landing tab: without an anchor the tabs open on the first route alphabetically (cart).
export const unstable_settings = { anchor: 'recipes' };

export default function TabsLayout() {
  return (
    <ActiveCookbookProvider>
      <ProfileLanguageSync />
      <ProfileAppearanceSync />
      <AppTabs />
      <InvitePopup />
      <UpdatePopup />
      <NicknamePopup />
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

/** Applies the theme and light/dark mode saved in the profile, so they follow the account to any device. */
function ProfileAppearanceSync() {
  const profile = useProfile();
  const { setThemeId, setMode } = useAppearance();
  const theme = profile.data?.theme;
  const colorMode = profile.data?.color_mode;

  useEffect(() => {
    if (isThemeId(theme)) setThemeId(theme);
  }, [theme, setThemeId]);

  useEffect(() => {
    if (isColorMode(colorMode)) setMode(colorMode);
  }, [colorMode, setMode]);

  return null;
}
