import { ActivityIndicator, Card, HelperText, List, Text } from 'react-native-paper';

import { Screen } from '@/components/screen';
import { useCookbooks, useProfile } from '@/hooks/use-cookbooks';
import { useT } from '@/i18n/i18n';

// Phase 1 placeholder: lists the user's cookbooks to prove auth + RLS work.
// Phase 2 replaces this with the paged, filterable recipe list.
export default function RecipesScreen() {
  const t = useT();
  const cookbooks = useCookbooks();
  const profile = useProfile();

  return (
    <Screen>
      <Card mode="contained">
        <Card.Title title={t('settings.cookbooks')} />
        <Card.Content>
          {cookbooks.isPending && <ActivityIndicator />}
          {cookbooks.error && <HelperText type="error">{t('common.error')}</HelperText>}
          {cookbooks.data?.map((cookbook) => (
            <List.Item
              key={cookbook.id}
              title={cookbook.name}
              description={cookbook.role}
              left={(props) => <List.Icon {...props} icon="book-open-variant" />}
              right={(props) =>
                cookbook.id === profile.data?.default_cookbook_id ? (
                  <List.Icon {...props} icon="star" />
                ) : null
              }
            />
          ))}
        </Card.Content>
      </Card>
      <Text variant="bodyMedium">{t('common.coming_soon')}</Text>
    </Screen>
  );
}
