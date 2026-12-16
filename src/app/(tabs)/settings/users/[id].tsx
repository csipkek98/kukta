import { Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ActivityIndicator, Card, Divider, HelperText, Portal, Snackbar, Switch, Text } from 'react-native-paper';

import { Screen } from '@/components/screen';
import { useAdminUsers, useSetPermissions, type AdminUser } from '@/hooks/use-admin-users';
import { useIsAdmin, useProfile } from '@/hooks/use-cookbooks';
import { useT } from '@/i18n/i18n';
import { useAuth } from '@/lib/auth';

/** Admin-only screen: the permissions of one account. */
export default function UserPermissionsScreen() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const profile = useProfile();
  const isAdmin = useIsAdmin();
  const users = useAdminUsers(isAdmin);
  const setPermissions = useSetPermissions();
  const [message, setMessage] = useState<string | null>(null);

  if (profile.isPending) return <ActivityIndicator style={styles.loading} />;
  if (!isAdmin) return <Redirect href="/settings" />;

  // Read the account from the fresh list, so the switches follow every save.
  const user = users.data?.find((u) => u.user_id === id) ?? null;
  const self = user?.user_id === session?.user.id;

  const change = async (changes: Partial<AdminUser>) => {
    if (!user) return;
    try {
      await setPermissions.mutateAsync({ ...user, ...changes });
      setMessage(t('admin.saved'));
    } catch {
      setMessage(t('common.error'));
    }
  };

  return (
    <Screen>
      {users.isPending && <ActivityIndicator style={styles.loading} />}
      {users.error && <HelperText type="error">{t('common.error')}</HelperText>}
      {users.data && !user && <Text variant="bodyMedium">{t('admin.no_users')}</Text>}

      {user && (
        <Card mode="outlined" style={styles.top}>
          <Card.Title
            title={user.display_name || user.email || '?'}
            subtitle={self ? `${user.email ?? ''} · ${t('admin.you')}` : (user.email ?? '')}
            titleVariant="titleMedium"
          />
          <Card.Content>
            <PermissionRow
              label={t('admin.read_only')}
              value={user.is_read_only}
              onChange={(v) => change({ is_read_only: v })}
            />
            <Divider />
            <PermissionRow
              label={t('admin.can_invite')}
              value={user.can_invite}
              onChange={(v) => change({ can_invite: v })}
            />
            <Divider />
            <PermissionRow
              label={t('admin.is_admin')}
              value={user.is_admin}
              disabled={self}
              onChange={(v) => change({ is_admin: v })}
            />
            {self && <HelperText type="info">{t('admin.own_admin_lock')}</HelperText>}
          </Card.Content>
        </Card>
      )}

      <Portal>
        <Snackbar visible={!!message} onDismiss={() => setMessage(null)} duration={3000}>
          {message ?? ''}
        </Snackbar>
      </Portal>
    </Screen>
  );
}

function PermissionRow({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <View style={styles.row}>
      <Text variant="bodyLarge" style={styles.label}>
        {label}
      </Text>
      <Switch value={value} onValueChange={onChange} disabled={disabled} />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { marginTop: 8 },
  loading: { padding: 16 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 },
  label: { flex: 1 },
});
