import { Redirect } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  ActivityIndicator,
  Card,
  Divider,
  HelperText,
  List,
  Portal,
  Searchbar,
  SegmentedButtons,
  Snackbar,
  Text,
} from 'react-native-paper';

import { Screen } from '@/components/screen';
import { ValueEditDialog } from '@/components/value-edit-dialog';
import { useAllUniv, useSetUniv } from '@/hooks/use-admin-settings';
import { useIsAdmin, useProfile } from '@/hooks/use-cookbooks';
import { DEFAULT_LANGUAGE, useT } from '@/i18n/i18n';

const MAX_RESULTS = 20;
const MAX_TEXT = 2000;

/**
 * Admin-only screen: edit the interface texts (univ). Keys come from the default language;
 * another language shows its own text, or a gap that saving fills in.
 */
export default function TextsScreen() {
  const t = useT();
  const profile = useProfile();
  const isAdmin = useIsAdmin();
  const univ = useAllUniv(isAdmin);
  const setUniv = useSetUniv();
  const [query, setQuery] = useState('');
  const [lang, setLang] = useState(DEFAULT_LANGUAGE);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const { languages, keys, texts } = useMemo(() => {
    const langs = new Set<string>([DEFAULT_LANGUAGE]);
    const keySet = new Set<string>();
    const byLang = new Map<string, string>();
    for (const row of univ.data ?? []) {
      langs.add(row.lang);
      byLang.set(`${row.lang}|${row.key}`, row.text);
      if (row.lang === DEFAULT_LANGUAGE) keySet.add(row.key);
    }
    return { languages: [...langs].sort(), keys: [...keySet].sort(), texts: byLang };
  }, [univ.data]);

  if (profile.isPending) return <ActivityIndicator style={styles.loading} />;
  if (!isAdmin) return <Redirect href="/settings" />;

  const textOf = (key: string) => texts.get(`${lang}|${key}`);
  const needle = query.trim().toLowerCase();
  const matches = keys.filter(
    (key) =>
      !needle ||
      key.toLowerCase().includes(needle) ||
      (textOf(key) ?? texts.get(`${DEFAULT_LANGUAGE}|${key}`) ?? '').toLowerCase().includes(needle),
  );

  const validate = (value: string) =>
    value.trim() !== '' && value.length <= MAX_TEXT ? null : t('admin.text_invalid');

  const save = async (value: string) => {
    if (!editingKey) return;
    setSaveError(null);
    try {
      await setUniv.mutateAsync({ key: editingKey, lang, text: value });
      setEditingKey(null);
      setMessage(t('admin.saved'));
    } catch {
      setSaveError(t('common.error'));
    }
  };

  return (
    <Screen>
      {univ.isPending && <ActivityIndicator style={styles.loading} />}
      {univ.error && <HelperText type="error">{t('common.error')}</HelperText>}

      {univ.data && (
        <Card mode="outlined" style={styles.top}>
          <Card.Content style={styles.gap}>
            <Text variant="bodyMedium">{t('admin.texts_hint')}</Text>
            {languages.length > 1 && (
              <SegmentedButtons
                value={lang}
                onValueChange={setLang}
                buttons={languages.map((l) => ({ value: l, label: l }))}
              />
            )}
            <Searchbar
              placeholder={t('admin.texts_search')}
              value={query}
              onChangeText={setQuery}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {matches.length === 0 && <Text variant="bodyMedium">{t('cookbook.no_user_match')}</Text>}
            {matches.slice(0, MAX_RESULTS).map((key, index) => {
              const text = textOf(key);
              return (
                <View key={key}>
                  {index > 0 && <Divider />}
                  <List.Item
                    title={text ?? t('admin.text_missing')}
                    titleNumberOfLines={3}
                    description={key}
                    right={(p) => <List.Icon {...p} icon="pencil-outline" />}
                    onPress={() => {
                      setSaveError(null);
                      setEditingKey(key);
                    }}
                  />
                </View>
              );
            })}
            {matches.length > MAX_RESULTS && (
              <HelperText type="info">{t('admin.more_results', { count: matches.length - MAX_RESULTS })}</HelperText>
            )}
          </Card.Content>
        </Card>
      )}

      {editingKey && (
        <ValueEditDialog
          key={`${lang}|${editingKey}`}
          visible
          title={t('admin.texts_title')}
          subtitle={`${editingKey} (${lang})`}
          label={t('admin.text_value')}
          initialValue={textOf(editingKey) ?? texts.get(`${DEFAULT_LANGUAGE}|${editingKey}`) ?? ''}
          multiline
          validate={validate}
          busy={setUniv.isPending}
          error={saveError}
          onSubmit={save}
          onDismiss={() => setEditingKey(null)}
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
  gap: { gap: 8 },
  loading: { padding: 16 },
});
