import { List, Text } from 'react-native-paper';

import { Screen } from '@/components/screen';
import { useT } from '@/i18n/i18n';

// Phase 5 adds the menu generator and random recipe screens.
export default function InspirationScreen() {
  const t = useT();
  return (
    <Screen>
      <List.Item title={t('inspiration.menu')} left={(p) => <List.Icon {...p} icon="silverware-fork-knife" />} />
      <List.Item title={t('inspiration.random')} left={(p) => <List.Icon {...p} icon="dice-5" />} />
      <Text variant="bodyMedium">{t('common.coming_soon')}</Text>
    </Screen>
  );
}
