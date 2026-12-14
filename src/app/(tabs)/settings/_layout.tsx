import { Stack } from 'expo-router';
import { Platform } from 'react-native';

import { useT } from '@/i18n/i18n';

export const unstable_settings = { anchor: 'index' };

export default function SettingsLayout() {
  const t = useT();
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{ title: t('tab.settings'), headerLargeTitle: Platform.OS === 'ios' }}
      />
      <Stack.Screen name="cookbooks/[id]" options={{ title: t('cookbook.title') }} />
    </Stack>
  );
}
