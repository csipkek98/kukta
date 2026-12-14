import { Stack } from 'expo-router';
import { Platform } from 'react-native';

import { useT } from '@/i18n/i18n';

// Opening /recipes/<id> directly still puts the list underneath, so "back" works.
export const unstable_settings = { anchor: 'index' };

export default function RecipesLayout() {
  const t = useT();
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{ title: t('tab.recipes'), headerLargeTitle: Platform.OS === 'ios' }}
      />
      <Stack.Screen name="[id]" options={{ title: '' }} />
    </Stack>
  );
}
