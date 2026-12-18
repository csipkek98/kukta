import { Redirect } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  ActivityIndicator,
  Button,
  Card,
  Divider,
  HelperText,
  IconButton,
  Portal,
  Searchbar,
  Snackbar,
  Text,
} from 'react-native-paper';

import { Screen } from '@/components/screen';
import { ValueEditDialog } from '@/components/value-edit-dialog';
import { useIsAdmin, useProfile } from '@/hooks/use-cookbooks';
import { useT } from '@/i18n/i18n';

type Item = { id: string; title: string };

type Props = {
  hint: string;
  addLabel: string;
  invalidMessage: string;
  maxLength: number;
  items: Item[] | undefined;
  loading: boolean;
  failed: boolean;
  onAdd: (value: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
};

/** Admin-only list of suggested values: search it, add one in a dialog, remove one with its bin button. */
export function PresetListScreen({
  hint,
  addLabel,
  invalidMessage,
  maxLength,
  items,
  loading,
  failed,
  onAdd,
  onDelete,
}: Props) {
  const t = useT();
  const profile = useProfile();
  const isAdmin = useIsAdmin();
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  if (profile.isPending) return <ActivityIndicator style={styles.loading} />;
  if (!isAdmin) return <Redirect href="/settings" />;

  const needle = query.trim().toLowerCase();
  const shown = (items ?? []).filter((item) => !needle || item.title.toLowerCase().includes(needle));

  const validate = (value: string) => {
    const length = value.trim().length;
    return length >= 1 && length <= maxLength ? null : invalidMessage;
  };

  const add = async (value: string) => {
    setBusy(true);
    setAddError(null);
    try {
      await onAdd(value.trim());
      setAdding(false);
      setMessage(t('admin.saved'));
    } catch {
      setAddError(t('common.error'));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    setBusy(true);
    try {
      await onDelete(id);
      setMessage(t('admin.saved'));
    } catch {
      setMessage(t('common.error'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Card mode="outlined" style={styles.top}>
        <Card.Content style={styles.gap}>
          <Text variant="bodyMedium">{hint}</Text>
          <Button
            mode="contained"
            icon="plus"
            style={styles.addButton}
            onPress={() => {
              setAddError(null);
              setAdding(true);
            }}>
            {addLabel}
          </Button>
          <Searchbar
            placeholder={t('admin.search')}
            value={query}
            onChangeText={setQuery}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </Card.Content>
        <Card.Content>
          {loading && <ActivityIndicator style={styles.loading} />}
          {failed && <HelperText type="error">{t('common.error')}</HelperText>}
          {items && shown.length === 0 && <Text variant="bodyMedium">{t('cookbook.no_user_match')}</Text>}
          {shown.map((item, index) => (
            <View key={item.id}>
              {index > 0 && <Divider />}
              <View style={styles.item}>
                <Text variant="bodyLarge" style={styles.itemTitle}>
                  {item.title}
                </Text>
                <IconButton
                  icon="delete-outline"
                  size={18}
                  style={styles.itemButton}
                  disabled={busy}
                  accessibilityLabel={t('admin.delete_item')}
                  onPress={() => remove(item.id)}
                />
              </View>
            </View>
          ))}
        </Card.Content>
      </Card>

      {adding && (
        <ValueEditDialog
          visible
          title={addLabel}
          label={addLabel}
          initialValue=""
          validate={validate}
          busy={busy}
          error={addError}
          onSubmit={add}
          onDismiss={() => setAdding(false)}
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
  gap: { gap: 8, paddingBottom: 8 },
  loading: { padding: 16 },
  addButton: { alignSelf: 'flex-start' },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 2 },
  itemTitle: { flex: 1 },
  itemButton: { margin: 0 },
});
