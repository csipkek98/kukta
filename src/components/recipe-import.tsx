import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, HelperText, TextInput } from 'react-native-paper';

import { importErrorKey, useImportRecipe } from '@/hooks/use-import-recipe';
import { useT } from '@/i18n/i18n';
import type { RecipeFormValues } from '@/lib/recipe-form';

type Props = {
  cookbookId: string;
  onImported: (values: RecipeFormValues) => void;
};

/** "Import from a link": reads a recipe page and hands the filled-in form values on. */
export function RecipeImport({ cookbookId, onImported }: Props) {
  const t = useT();
  const importRecipe = useImportRecipe();
  const [url, setUrl] = useState('');
  const [done, setDone] = useState(false);

  const run = () => {
    setDone(false);
    importRecipe.mutate(
      { url: url.trim(), cookbookId },
      {
        onSuccess: (values) => {
          setDone(true);
          setUrl('');
          onImported(values);
        },
      },
    );
  };

  return (
    <Card mode="outlined">
      <Card.Title title={t('recipe.import_title')} titleVariant="titleMedium" />
      <Card.Content style={styles.content}>
        <HelperText type="info" style={styles.hint}>
          {t('recipe.import_hint')}
        </HelperText>
        <View style={styles.row}>
          <TextInput
            mode="outlined"
            dense
            label={t('recipe.import_url')}
            value={url}
            onChangeText={setUrl}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            style={styles.input}
            onSubmitEditing={() => url.trim() && run()}
          />
          <Button
            mode="contained-tonal"
            icon="download"
            onPress={run}
            loading={importRecipe.isPending}
            disabled={importRecipe.isPending || url.trim() === ''}>
            {t('recipe.import_button')}
          </Button>
        </View>
        {importRecipe.isError && <HelperText type="error">{t(importErrorKey(importRecipe.error))}</HelperText>}
        {done && <HelperText type="info">{t('recipe.import_done')}</HelperText>}
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { gap: 4 },
  hint: { paddingHorizontal: 0 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  input: { flexGrow: 1, flexBasis: 240 },
});
