import { Redirect } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ActivityIndicator, Card, Divider, HelperText, List, Portal, Snackbar, Text } from 'react-native-paper';

import { Screen } from '@/components/screen';
import { ValueEditDialog } from '@/components/value-edit-dialog';
import { useLimits, useSetLimit } from '@/hooks/use-admin-settings';
import { useIsAdmin, useProfile } from '@/hooks/use-cookbooks';
import { useT } from '@/i18n/i18n';

const MAX_VALUE = 1_000_000;

/** Admin-only screen: the size and quantity limits (the database enforces them). */
export default function LimitsScreen() {
  const t = useT();
  const profile = useProfile();
  const isAdmin = useIsAdmin();
  const limits = useLimits(isAdmin);
  const setLimit = useSetLimit();
  const [editing, setEditing] = useState<{ key: string; value: number } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  if (profile.isPending) return <ActivityIndicator style={styles.loading} />;
  if (!isAdmin) return <Redirect href="/settings" />;

  const validate = (value: string) => {
    const n = Number(value.trim());
    return /^\d+$/.test(value.trim()) && n >= 1 && n <= MAX_VALUE ? null : t('admin.limit_invalid');
  };

  const save = async (value: string) => {
    if (!editing) return;
    setSaveError(null);
    try {
      await setLimit.mutateAsync({ key: editing.key, value: Number(value.trim()) });
      setEditing(null);
      setMessage(t('admin.saved'));
    } catch {
      setSaveError(t('common.error'));
    }
  };

  return (
    <Screen>
      {limits.isPending && <ActivityIndicator style={styles.loading} />}
      {limits.error && <HelperText type="error">{t('common.error')}</HelperText>}

      {limits.data && (
        <Card mode="outlined" style={styles.top}>
          <Card.Content style={styles.hint}>
            <Text variant="bodyMedium">{t('admin.limits_hint')}</Text>
            <Text variant="bodySmall">{t('admin.limits_hint_example')}</Text>
            <Text variant="bodyMedium">{t('admin.limits_hint_scope')}</Text>
          </Card.Content>
          <Card.Content>
            {limits.data.map((limit, index) => (
              <View key={limit.key}>
                {index > 0 && <Divider />}
                <List.Item
                  title={t(`limit.${limit.key}`)}
                  description={limit.key}
                  right={() => (
                    <Text variant="titleMedium" style={styles.value}>
                      {limit.value}
                    </Text>
                  )}
                  onPress={() => {
                    setSaveError(null);
                    setEditing(limit);
                  }}
                />
              </View>
            ))}
          </Card.Content>
        </Card>
      )}

      {editing && (
        <ValueEditDialog
          key={editing.key}
          visible
          title={t('admin.limits_title')}
          subtitle={t(`limit.${editing.key}`)}
          label={t('admin.limit_value')}
          initialValue={String(editing.value)}
          numeric
          validate={validate}
          busy={setLimit.isPending}
          error={saveError}
          onSubmit={save}
          onDismiss={() => setEditing(null)}
        />
      )}

      <Portal>
        <Snackbar visible={!!message} onDismiss={() => setMessage(null)} duration={3000}>
          {message ?? ''}
        </Snackbar>
      </Portal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { marginTop: 8 },
  loading: { padding: 16 },
  hint: { gap: 8, paddingBottom: 8 },
  value: { alignSelf: 'center' },
});
