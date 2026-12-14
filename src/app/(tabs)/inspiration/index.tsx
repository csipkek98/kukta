import { router } from 'expo-router';
import { Card, List } from 'react-native-paper';

import { Screen } from '@/components/screen';
import { useT } from '@/i18n/i18n';

export default function InspirationScreen() {
  const t = useT();
  return (
    <Screen>
      <Card mode="outlined" onPress={() => router.push('/inspiration/menu')}>
        <List.Item
          title={t('inspiration.menu')}
          description={t('inspiration.menu_hint')}
          descriptionNumberOfLines={3}
          left={(p) => <List.Icon {...p} icon="silverware-fork-knife" />}
          right={(p) => <List.Icon {...p} icon="chevron-right" />}
        />
      </Card>
      <Card mode="outlined" onPress={() => router.push('/inspiration/random')}>
        <List.Item
          title={t('inspiration.random')}
          description={t('inspiration.random_hint')}
          descriptionNumberOfLines={3}
          left={(p) => <List.Icon {...p} icon="dice-5" />}
          right={(p) => <List.Icon {...p} icon="chevron-right" />}
        />
      </Card>
    </Screen>
  );
}
