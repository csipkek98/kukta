import { Redirect, router, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { ActivityIndicator, Card, Divider, List } from 'react-native-paper';

import { Screen } from '@/components/screen';
import { useIsAdmin, useProfile } from '@/hooks/use-cookbooks';
import { useT } from '@/i18n/i18n';

/** Admin-only start page: everything an admin can change in one place. */
export default function AdminPanelScreen() {
  const t = useT();
  const profile = useProfile();
  const isAdmin = useIsAdmin();

  // Wait for the profile, then keep everybody but admins out (the database refuses them anyway).
  if (profile.isPending) return <ActivityIndicator style={styles.loading} />;
  if (!isAdmin) return <Redirect href="/settings" />;

  const entries: { title: string; icon: string; href: Href }[] = [
    { title: t('admin.entry'), icon: 'account-key-outline', href: '/settings/users' },
    { title: t('admin.limits_entry'), icon: 'tune-variant', href: '/settings/limits' },
    { title: t('admin.side_dishes_entry'), icon: 'silverware-fork-knife', href: '/settings/side-dishes' },
    { title: t('admin.units_entry'), icon: 'scale-balance', href: '/settings/units' },
    { title: t('admin.texts_entry'), icon: 'translate', href: '/settings/texts' },
  ];

  return (
    <Screen>
      <Card mode="outlined" style={styles.top}>
        {entries.map((entry, index) => (
          <View key={entry.title}>
            {index > 0 && <Divider />}
            <List.Item
              title={entry.title}
              left={(p) => <List.Icon {...p} icon={entry.icon} />}
              right={(p) => <List.Icon {...p} icon="chevron-right" />}
              onPress={() => router.push(entry.href)}
            />
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { marginTop: 8 },
  loading: { padding: 16 },
});
