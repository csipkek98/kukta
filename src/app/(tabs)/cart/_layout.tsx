import { Stack } from 'expo-router';
import { Platform } from 'react-native';

import { useStackScreenOptions } from '@/hooks/use-stack-options';
import { useT } from '@/i18n/i18n';

export default function CartLayout() {
  const t = useT();
  const screenOptions = useStackScreenOptions();
  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen
        name="index"
        options={{ title: t('tab.cart'), headerLargeTitle: Platform.OS === 'ios' }}
      />
    </Stack>
  );
}
