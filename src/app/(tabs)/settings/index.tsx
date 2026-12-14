import { Button, Card, Text } from 'react-native-paper';

import { Screen } from '@/components/screen';
import { useT } from '@/i18n/i18n';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

// Phase 4 adds default cookbook, language, cookbooks, members and invites.
export default function SettingsScreen() {
  const t = useT();
  const { session } = useAuth();

  return (
    <Screen>
      <Card mode="contained">
        <Card.Content style={{ gap: 4 }}>
          <Text variant="labelMedium">{t('settings.signed_in_as')}</Text>
          <Text variant="bodyLarge">{session?.user.email}</Text>
        </Card.Content>
        <Card.Actions>
          <Button mode="outlined" icon="logout" onPress={() => supabase.auth.signOut()}>
            {t('auth.sign_out')}
          </Button>
        </Card.Actions>
      </Card>
    </Screen>
  );
}
