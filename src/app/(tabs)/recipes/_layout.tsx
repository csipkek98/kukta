import { Stack } from 'expo-router';
import { Platform } from 'react-native';

import { useStackScreenOptions } from '@/hooks/use-stack-options';
import { useT } from '@/i18n/i18n';

// Opening a recipe URL directly still puts the list underneath, so "back" works.
export const unstable_settings = { anchor: 'index' };

export default function RecipesLayout() {
  const t = useT();
  const screenOptions = useStackScreenOptions();
  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen
        name="index"
        options={{ title: t('tab.recipes'), headerLargeTitle: Platform.OS === 'ios' }}
      />
      <Stack.Screen name="[id]/index" options={{ title: '' }} />
      <Stack.Screen name="[id]/edit" options={{ title: t('recipe.edit_title') }} />
      <Stack.Screen name="new" options={{ title: t('recipe.new') }} />
    </Stack>
  );
}
