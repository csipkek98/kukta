import { router, Stack } from 'expo-router';
import { HelperText } from 'react-native-paper';

import { RecipeForm } from '@/components/recipe-form';
import { Screen } from '@/components/screen';
import { useActiveCookbook } from '@/hooks/use-active-cookbook';
import { useSaveRecipe } from '@/hooks/use-recipes';
import { useT } from '@/i18n/i18n';
import { canEdit } from '@/lib/permissions';
import { emptyRecipe } from '@/lib/recipe-form';

export default function NewRecipeScreen() {
  const t = useT();
  const { cookbook, cookbooks } = useActiveCookbook();
  const save = useSaveRecipe();

  // Start in the cookbook being browsed, if the user may write to it.
  const target = cookbook && canEdit(cookbook.role) ? cookbook : cookbooks.find((c) => canEdit(c.role));

  return (
    <Screen>
      <Stack.Screen options={{ title: t('recipe.new') }} />
      {target ? (
        <RecipeForm
          defaultValues={emptyRecipe(target.id)}
          onSubmit={async (values) => {
            const id = await save.mutateAsync({ values });
            router.replace({ pathname: '/recipes/[id]', params: { id } });
          }}
          onCancel={() => router.back()}
        />
      ) : (
        <HelperText type="info">{t('recipe.no_editable_cookbook')}</HelperText>
      )}
    </Screen>
  );
}
