import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { HelperText } from 'react-native-paper';

import { RecipeForm } from '@/components/recipe-form';
import { RecipeImport } from '@/components/recipe-import';
import { Screen } from '@/components/screen';
import { useActiveCookbook } from '@/hooks/use-active-cookbook';
import { useSaveRecipe } from '@/hooks/use-recipes';
import { useT } from '@/i18n/i18n';
import { canEdit } from '@/lib/permissions';
import { emptyRecipe, type RecipeFormValues } from '@/lib/recipe-form';

export default function NewRecipeScreen() {
  const t = useT();
  const { cookbook, cookbooks } = useActiveCookbook();
  const save = useSaveRecipe();
  // An import fills the whole form; the key makes the form start over with the new values.
  const [imported, setImported] = useState<{ values: RecipeFormValues; key: number } | null>(null);

  // Start in the cookbook being browsed, if the user may write to it.
  const target = cookbook && canEdit(cookbook.role) ? cookbook : cookbooks.find((c) => canEdit(c.role));

  return (
    <Screen>
      <Stack.Screen options={{ title: t('recipe.new') }} />
      {target ? (
        <>
          <RecipeImport
            cookbookId={target.id}
            onImported={(values) => setImported((prev) => ({ values, key: (prev?.key ?? 0) + 1 }))}
          />
          <RecipeForm
            key={imported?.key ?? 0}
            defaultValues={imported?.values ?? emptyRecipe(target.id)}
            onSubmit={async (values) => {
              const id = await save.mutateAsync({ values });
              router.replace({ pathname: '/recipes/[id]', params: { id } });
            }}
            onCancel={() => router.back()}
          />
        </>
      ) : (
        <HelperText type="info">{t('recipe.no_editable_cookbook')}</HelperText>
      )}
    </Screen>
  );
}
