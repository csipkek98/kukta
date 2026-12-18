import { Stack } from 'expo-router';
import { Platform } from 'react-native';

import { useStackScreenOptions } from '@/hooks/use-stack-options';
import { useT } from '@/i18n/i18n';

export const unstable_settings = { anchor: 'index' };

export default function SettingsLayout() {
  const t = useT();
  const screenOptions = useStackScreenOptions();
  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen
        name="index"
        options={{ title: t('tab.settings'), headerLargeTitle: Platform.OS === 'ios' }}
      />
      <Stack.Screen name="cookbooks/[id]" options={{ title: t('cookbook.title') }} />
      <Stack.Screen name="admin" options={{ title: t('admin.panel_title') }} />
      <Stack.Screen name="users/index" options={{ title: t('admin.title') }} />
      <Stack.Screen name="users/[id]" options={{ title: t('admin.title') }} />
      <Stack.Screen name="limits" options={{ title: t('admin.limits_title') }} />
      <Stack.Screen name="side-dishes" options={{ title: t('admin.side_dishes_title') }} />
      <Stack.Screen name="units" options={{ title: t('admin.units_title') }} />
      <Stack.Screen name="texts"options={{ title: t('admin.texts_title') }} />
    </Stack>
  );
}
