import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ActivityIndicator, Card, Divider, HelperText, List, Searchbar, Text } from 'react-native-paper';

import { Screen } from '@/components/screen';
import { useAdminUsers } from '@/hooks/use-admin-users';
import { useIsAdmin, useProfile } from '@/hooks/use-cookbooks';
import { useT } from '@/i18n/i18n';

/** How many matches the list shows at once; the search narrows it down. */
const MAX_RESULTS = 8;

/** Admin-only screen: a searchable list of accounts; a tap opens that account's permissions. */
export default function UsersScreen() {
  const t = useT();
  const profile = useProfile();
  const isAdmin = useIsAdmin();
  const users = useAdminUsers(isAdmin);
  const [query, setQuery] = useState('');

  // Wait for the profile, then keep everybody but admins out (the database refuses them anyway).
  if (profile.isPending) return <ActivityIndicator style={styles.loading} />;
  if (!isAdmin) return <Redirect href="/settings" />;

  const needle = query.trim().toLowerCase();
  const matches = (users.data ?? []).filter(
    (u) => !needle || `${u.display_name ?? ''} ${u.email ?? ''}`.toLowerCase().includes(needle),
  );

  return (
    <Screen>
      {users.isPending && <ActivityIndicator style={styles.loading} />}
      {users.error && <HelperText type="error">{t('common.error')}</HelperText>}

      {users.data && (
        <Card mode="outlined" style={styles.top}>
          <Card.Title title={t('admin.choose_user')} titleVariant="titleMedium" />
          <Card.Content style={styles.gap}>
            <Searchbar
              placeholder={t('admin.search')}
              value={query}
              onChangeText={setQuery}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {users.data.length === 0 && <Text variant="bodyMedium">{t('admin.no_users')}</Text>}
            {users.data.length > 0 && matches.length === 0 && (
              <Text variant="bodyMedium">{t('cookbook.no_user_match')}</Text>
            )}
            {matches.slice(0, MAX_RESULTS).map((user, index) => (
              <View key={user.user_id}>
                {index > 0 && <Divider />}
                <List.Item
                  title={user.display_name || user.email || '?'}
                  description={user.display_name ? user.email : undefined}
                  left={(p) => <List.Icon {...p} icon={user.is_admin ? 'shield-account' : 'account-outline'} />}
                  right={(p) => <List.Icon {...p} icon="chevron-right" />}
                  onPress={() =>
                    router.push({ pathname: '/settings/users/[id]', params: { id: user.user_id } })
                  }
                />
              </View>
            ))}
            {matches.length > MAX_RESULTS && (
              <HelperText type="info">
                {t('cookbook.more_users', { count: matches.length - MAX_RESULTS })}
              </HelperText>
            )}
          </Card.Content>
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { marginTop: 8 },
  gap: { gap: 8 },
  loading: { padding: 16 },
});
