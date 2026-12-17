import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Checkbox, HelperText, Text } from 'react-native-paper';

import { AddToCartButton } from '@/components/add-to-cart-button';
import { Chip } from '@/components/chip';
import { ChipRow } from '@/components/chip-row';
import { CookbookPicker, SourcePicker, SpeedPicker } from '@/components/inspiration-controls';
import { photoStyle, RecipeImage } from '@/components/recipe-image';
import { Screen } from '@/components/screen';
import { useActiveCookbook } from '@/hooks/use-active-cookbook';
import { useRandomRecipe, useSideDishOptions } from '@/hooks/use-inspiration';
import { useCourseTypes } from '@/hooks/use-lookups';
import type { Source, Speed } from '@/hooks/use-recipes';
import { useT } from '@/i18n/i18n';
import { formatIngredient } from '@/lib/format';
import { unitLabel } from '@/lib/units';

export default function RandomRecipeScreen() {
  const t = useT();
  const active = useActiveCookbook();
  const { courseTypes, labelOf } = useCourseTypes();
  const random = useRandomRecipe();

  const [pickedCookbookId, setCookbookId] = useState<string | null>(null);
  const cookbookId = pickedCookbookId ?? active.cookbook?.id;
  const [speed, setSpeed] = useState<Speed>(null);
  const [source, setSource] = useState<Source>(null);
  const [courseTypeId, setCourseTypeId] = useState<number | null>(null);
  const [pickedSideDish, setSideDish] = useState<string | null>(null);

  const sideDishes = useSideDishOptions(cookbookId);
  // A side dish picked in another cookbook does not apply here.
  const sideDish = pickedSideDish && sideDishes.data?.includes(pickedSideDish) ? pickedSideDish : null;

  // Checked ingredients belong to one recipe; a new recipe starts unchecked.
  const recipe = random.data;
  const [checks, setChecks] = useState<{ recipeId: string | null; ids: string[] }>({ recipeId: null, ids: [] });
  const checked = checks.recipeId === recipe?.id ? checks.ids : [];
  const toggle = (id: string) =>
    setChecks({
      recipeId: recipe?.id ?? null,
      ids: checked.includes(id) ? checked.filter((x) => x !== id) : [...checked, id],
    });

  const roll = () => {
    if (!cookbookId) return;
    random.mutate({
      filters: { cookbookId, speed, source, courseTypeId, sideDish },
      previousId: recipe?.id,
    });
  };

  const choiceChip = (key: string, label: string, selected: boolean, onPress: () => void) => (
    <Chip key={key} selected={selected} showSelectedCheck={false} mode={selected ? 'flat' : 'outlined'} onPress={onPress}>
      {label}
    </Chip>
  );

  return (
    <Screen>
      <Card mode="outlined">
        <Card.Content style={styles.controls}>
          <CookbookPicker value={cookbookId} onChange={setCookbookId} />
          <SpeedPicker value={speed} onChange={setSpeed} />
          <SourcePicker value={source} onChange={setSource} />

          <View style={styles.gap}>
            <Text variant="labelMedium">{t('recipe.course_type')}</Text>
            <ChipRow gap={6}>
              {choiceChip('any', t('recipe.course_any'), courseTypeId == null, () => setCourseTypeId(null))}
              {courseTypes.map((c) =>
                choiceChip(String(c.id), c.label, c.id === courseTypeId, () => setCourseTypeId(c.id)),
              )}
            </ChipRow>
          </View>

          {(sideDishes.data?.length ?? 0) > 0 && (
            <View style={styles.gap}>
              <Text variant="labelMedium">{t('recipe.side_dishes')}</Text>
              <ChipRow gap={6}>
                {choiceChip('any', t('inspiration.side_any'), sideDish == null, () => setSideDish(null))}
                {sideDishes.data!.map((side) => choiceChip(side, side, side === sideDish, () => setSideDish(side)))}
              </ChipRow>
            </View>
          )}

          <Button
            mode="contained"
            icon={recipe ? 'refresh' : 'dice-5'}
            onPress={roll}
            loading={random.isPending}
            disabled={!cookbookId || random.isPending}
            style={styles.go}>
            {recipe ? t('inspiration.again') : t('inspiration.generate')}
          </Button>
        </Card.Content>
      </Card>

      {random.isError && <HelperText type="error">{t('common.error')}</HelperText>}

      {random.isSuccess && !recipe && (
        <Card mode="outlined">
          <Card.Content style={styles.message}>
            <Text variant="bodyLarge">{t('inspiration.no_match')}</Text>
          </Card.Content>
        </Card>
      )}

      {recipe && (
        <Card mode="elevated">
          {/* Paper only pads the bottom of a card's last child, so add it when no actions follow. */}
          <Card.Content style={[styles.result, checked.length === 0 && styles.resultEnd]}>
            {recipe.image_path && (
              <RecipeImage path={recipe.image_path} style={photoStyle} accessibilityLabel={recipe.name} />
            )}
            <View style={styles.titleRow}>
              <Text variant="headlineSmall" style={styles.flex}>
                {recipe.name}
              </Text>
              <Button
                mode="contained-tonal"
                icon="open-in-new"
                onPress={() =>
                  // withAnchor: put the recipe list under it, so the recipe page has a back button.
                  router.push({ pathname: '/recipes/[id]', params: { id: recipe.id } }, { withAnchor: true })
                }>
                {t('inspiration.open_recipe')}
              </Button>
            </View>
            <View style={styles.chipsWrap}>
              {labelOf(recipe.course_type_id) && (
                <Chip compact icon="silverware-variant">
                  {labelOf(recipe.course_type_id)}
                </Chip>
              )}
              <Chip compact icon={recipe.is_fast ? 'lightning-bolt' : 'clock-outline'}>
                {recipe.is_fast ? t('recipe.speed_fast') : t('recipe.speed_slow')}
              </Chip>
              {recipe.is_imported && (
                <Chip compact icon="download">
                  {t('recipe.imported')}
                </Chip>
              )}
              {recipe.servings != null && (
                <Chip compact icon="account-group-outline">
                  {t('recipe.servings_count', { count: recipe.servings })}
                </Chip>
              )}
              {recipe.side_dishes.map((side) => (
                <Chip key={side} compact mode="outlined">
                  {side}
                </Chip>
              ))}
            </View>
            {recipe.description && <Text variant="bodyLarge">{recipe.description}</Text>}
            <AddToCartButton recipeId={recipe.id} />

            <View style={styles.checklistHeader}>
              <Text variant="titleMedium" style={styles.flex}>
                {t('inspiration.ingredients_check')}
              </Text>
              {recipe.ingredients.length > 0 && (
                <Text variant="labelMedium">
                  {t('inspiration.checked', { done: checked.length, total: recipe.ingredients.length })}
                </Text>
              )}
            </View>
            {recipe.ingredients.length === 0 ? (
              <Text variant="bodyMedium">{t('recipe.no_ingredients')}</Text>
            ) : (
              <View>
                {recipe.ingredients.map((ingredient) => (
                  <Checkbox.Item
                    key={ingredient.id}
                    label={formatIngredient(
                      ingredient,
                      unitLabel(t, ingredient.unit_code),
                    )}
                    status={checked.includes(ingredient.id) ? 'checked' : 'unchecked'}
                    onPress={() => toggle(ingredient.id)}
                    position="leading"
                    labelStyle={[styles.ingredient, checked.includes(ingredient.id) && styles.done]}
                    style={styles.checkItem}
                  />
                ))}
              </View>
            )}
          </Card.Content>
          {checked.length > 0 && (
            <Card.Actions>
              <Button onPress={() => setChecks({ recipeId: recipe.id, ids: [] })}>
                {t('inspiration.reset_checks')}
              </Button>
            </Card.Actions>
          )}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  controls: { gap: 16 },
  gap: { gap: 4 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  go: { alignSelf: 'flex-start' },
  message: { alignItems: 'center', paddingVertical: 24 },
  result: { gap: 12 },
  resultEnd: { paddingBottom: 16 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checklistHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  flex: { flex: 1 },
  checkItem: { paddingHorizontal: 0, paddingVertical: 2 },
  ingredient: { textAlign: 'left' },
  done: { textDecorationLine: 'line-through', opacity: 0.6 },
});
