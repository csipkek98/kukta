import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, HelperText } from 'react-native-paper';

import { RecipeForm } from '@/components/recipe-form';
import { Screen } from '@/components/screen';
import { useActiveCookbook } from '@/hooks/use-active-cookbook';
import { useRecipe, useSaveRecipe } from '@/hooks/use-recipes';
import { useT } from '@/i18n/i18n';
import { canEdit } from '@/lib/permissions';
import { recipeToForm } from '@/lib/recipe-form';

export default function EditRecipeScreen() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const recipe = useRecipe(id);
  const { cookbooks } = useActiveCookbook();
  const save = useSaveRecipe();

  const title = <Stack.Screen options={{ title: t('recipe.edit_title') }} />;

  if (recipe.isPending) {
    return (
      <Screen>
        {title}
        <ActivityIndicator style={{ padding: 24 }} />
      </Screen>
    );
  }
  if (recipe.error || !recipe.data) {
    return (
      <Screen>
        {title}
        <HelperText type="error">{recipe.error ? t('common.error') : t('recipe.not_found')}</HelperText>
      </Screen>
    );
  }

  const role = cookbooks.find((c) => c.id === recipe.data!.cookbook_id)?.role;
  if (!canEdit(role)) {
    return (
      <Screen>
        {title}
        <HelperText type="info">{t('recipe.read_only')}</HelperText>
      </Screen>
    );
  }

  return (
    <Screen>
      {title}
      <RecipeForm
        // Remount with fresh defaults if the recipe changes underneath (e.g. after save).
        key={recipe.data.updated_at}
        defaultValues={recipeToForm(recipe.data)}
        onSubmit={async (values) => {
          await save.mutateAsync({ values, id, previousImagePath: recipe.data!.image_path });
          router.back();
        }}
        onCancel={() => router.back()}
      />
    </Screen>
  );
}
