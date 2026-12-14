import { Stack } from 'expo-router';
import { Platform } from 'react-native';

import { useT } from '@/i18n/i18n';

export const unstable_settings = { anchor: 'index' };

export default function InspirationLayout() {
  const t = useT();
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{ title: t('tab.inspiration'), headerLargeTitle: Platform.OS === 'ios' }}
      />
      <Stack.Screen name="menu" options={{ title: t('inspiration.menu') }} />
      <Stack.Screen name="random" options={{ title: t('inspiration.random') }} />
    </Stack>
  );
}
