import { router, Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { ActivityIndicator, Card, Chip, Divider, HelperText, IconButton, Text } from 'react-native-paper';

import { AddToCartButton } from '@/components/add-to-cart-button';
import { photoStyle, RecipeImage } from '@/components/recipe-image';
import { Screen } from '@/components/screen';
import { useActiveCookbook } from '@/hooks/use-active-cookbook';
import { canEdit } from '@/lib/permissions';
import { useCourseTypes } from '@/hooks/use-lookups';
import { useRecipe } from '@/hooks/use-recipes';
import { useT } from '@/i18n/i18n';
import { formatIngredient } from '@/lib/format';
import { unitLabel } from '@/lib/units';

export default function RecipeScreen() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const recipe = useRecipe(id);
  const { labelOf } = useCourseTypes();
  const { cookbooks } = useActiveCookbook();

  if (recipe.isPending) {
    return (
      <Screen>
        <ActivityIndicator style={styles.loading} />
      </Screen>
    );
  }
  if (recipe.error || !recipe.data) {
    return (
      <Screen>
        <Stack.Screen options={{ title: '' }} />
        <HelperText type="error">
          {recipe.error ? t('common.error') : t('recipe.not_found')}
        </HelperText>
      </Screen>
    );
  }

  const r = recipe.data;
  const courseLabel = labelOf(r.course_type_id);
  const editable = canEdit(cookbooks.find((c) => c.id === r.cookbook_id)?.role);

  return (
    <Screen>
      <Stack.Screen options={{ title: r.name }} />

      {r.image_path && <RecipeImage path={r.image_path} style={photoStyle} accessibilityLabel={r.name} />}

      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text variant="headlineMedium" style={styles.title}>
            {r.name}
          </Text>
          {editable && (
            <IconButton
              icon="pencil"
              style={styles.editButton}
              accessibilityLabel={t('common.edit')}
              onPress={() => router.push({ pathname: '/recipes/[id]/edit', params: { id: r.id } })}
            />
          )}
        </View>
        <View style={styles.chips}>
          {r.cookbooks && (
            <Chip icon="book-open-variant" compact>
              {r.cookbooks.name}
            </Chip>
          )}
          {courseLabel && (
            <Chip icon="silverware-variant" compact>
              {courseLabel}
            </Chip>
          )}
          <Chip icon={r.is_fast ? 'lightning-bolt' : 'clock-outline'} compact>
            {r.is_fast ? t('recipe.speed_fast') : t('recipe.speed_slow')}
          </Chip>
          {r.is_imported && (
            <Chip icon="download" compact>
              {t('recipe.imported')}
            </Chip>
          )}
          {r.servings != null && (
            <Chip icon="account-group-outline" compact>
              {t('recipe.servings_count', { count: r.servings })}
            </Chip>
          )}
        </View>
        {r.description && <Text variant="bodyLarge">{r.description}</Text>}
        <AddToCartButton recipeId={r.id} />
      </View>

      {r.side_dishes.length > 0 && (
        <Section title={t('recipe.side_dishes')}>
          <View style={styles.chips}>
            {r.side_dishes.map((side) => (
              <Chip key={side} compact mode="outlined">
                {side}
              </Chip>
            ))}
          </View>
        </Section>
      )}

      <Section title={t('recipe.ingredients')}>
        {r.recipe_ingredients.length === 0 ? (
          <Text variant="bodyMedium">{t('recipe.no_ingredients')}</Text>
        ) : (
          r.recipe_ingredients.map((ingredient, index) => (
            <View key={ingredient.id}>
              {index > 0 && <Divider />}
              <Text variant="bodyLarge" style={styles.ingredient}>
                {formatIngredient(
                  ingredient,
                  unitLabel(t, ingredient.unit_code),
                )}
              </Text>
            </View>
          ))
        )}
      </Section>

      {r.instructions && (
        <Section title={t('recipe.instructions')}>
          <Text variant="bodyLarge">{r.instructions}</Text>
        </Section>
      )}
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card mode="outlined">
      <Card.Title title={title} titleVariant="titleMedium" />
      <Card.Content style={styles.sectionContent}>{children}</Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  loading: { padding: 24 },
  header: { gap: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1 },
  editButton: { margin: 0 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sectionContent: { gap: 4 },
  ingredient: { paddingVertical: 6 },
});
