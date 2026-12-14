import { NativeTabs } from 'expo-router/native-tabs';
import { useTheme } from 'react-native-paper';

import { useMyInvites } from '@/hooks/use-cookbook-admin';
import { useT } from '@/i18n/i18n';

// Native (iOS / Android) tab bar. The web version is app-tabs.web.tsx.
export default function AppTabs() {
  const t = useT();
  const theme = useTheme();
  const invites = useMyInvites().data?.length ?? 0;

  return (
    <NativeTabs
      backgroundColor={theme.colors.surface}
      indicatorColor={theme.colors.secondaryContainer}
      labelStyle={{ selected: { color: theme.colors.primary } }}>
      <NativeTabs.Trigger name="recipes">
        <NativeTabs.Trigger.Label>{t('tab.recipes')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="book" md="menu_book" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="inspiration">
        <NativeTabs.Trigger.Label>{t('tab.inspiration')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="sparkles" md="auto_awesome" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Label>{t('tab.settings')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="gearshape" md="settings" />
        {invites > 0 && <NativeTabs.Trigger.Badge>{String(invites)}</NativeTabs.Trigger.Badge>}
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
