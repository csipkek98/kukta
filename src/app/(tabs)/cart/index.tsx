import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  ActivityIndicator,
  Button,
  Card,
  Checkbox,
  HelperText,
  Icon,
  IconButton,
  Text,
  useTheme,
} from 'react-native-paper';

import { ConfirmDialog } from '@/components/dialogs';
import { ResponsiveSegmentedButtons } from '@/components/responsive-segmented-buttons';
import { Screen } from '@/components/screen';
import { useCart, useRemoveFromCart, useSetChecked, type CartRecipe } from '@/hooks/use-cart';
import { useT } from '@/i18n/i18n';
import { mergeItems } from '@/lib/cart';
import { formatIngredient } from '@/lib/format';
import { unitLabel } from '@/lib/units';

type CartView = 'recipes' | 'to_buy';
/** What the confirm dialog is about to remove: one recipe, or the whole cart. */
type Removal = CartRecipe | 'all' | null;

export default function CartScreen() {
  const t = useT();
  const theme = useTheme();
  const cart = useCart();
  const setChecked = useSetChecked();
  const remove = useRemoveFromCart();
  const [view, setView] = useState<CartView>('recipes');
  const [removal, setRemoval] = useState<Removal>(null);

  // The cart may have changed on another device since the tab was last open.
  const { refetch } = cart;
  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch]),
  );

  if (cart.isPending) {
    return (
      <Screen>
        <ActivityIndicator style={styles.loading} />
      </Screen>
    );
  }
  if (!cart.data) {
    return (
      <Screen>
        <HelperText type="error">{t('common.error')}</HelperText>
        <Button onPress={() => refetch()}>{t('common.retry')}</Button>
      </Screen>
    );
  }
  if (cart.data.length === 0) {
    return (
      <Screen>
        <Card mode="outlined">
          <Card.Content style={styles.empty}>
            <Text variant="bodyLarge" style={styles.center}>
              {t('cart.empty')}
            </Text>
            <Button mode="contained-tonal" icon="book-open-variant" onPress={() => router.push('/recipes')}>
              {t('cart.browse')}
            </Button>
          </Card.Content>
        </Card>
      </Screen>
    );
  }

  const items = cart.data.flatMap((recipe) => recipe.cart_items);
  const missing = mergeItems(items.filter((item) => !item.checked));
  const bought = mergeItems(items.filter((item) => item.checked));

  const row = (
    key: string,
    ids: string[],
    item: Parameters<typeof formatIngredient>[0] & { unit_code: string | null },
    checked: boolean,
  ) => (
    <Checkbox.Item
      key={key}
      label={formatIngredient(item, unitLabel(t, item.unit_code))}
      status={checked ? 'checked' : 'unchecked'}
      onPress={() => setChecked.mutate({ ids, checked: !checked })}
      position="leading"
      labelStyle={[styles.label, checked && styles.done]}
      style={styles.checkItem}
    />
  );

  const confirmRemoval = () =>
    remove.mutate(removal === 'all' ? undefined : removal?.id, { onSuccess: () => setRemoval(null) });
  const closeDialog = () => {
    setRemoval(null);
    remove.reset();
  };

  return (
    <Screen>
      <Text variant="titleMedium">
        {missing.length === 0 ? t('cart.all_done') : t('cart.remaining', { count: missing.length })}
      </Text>

      <ResponsiveSegmentedButtons
        value={view}
        onValueChange={(value) => setView(value as CartView)}
        buttons={[
          { value: 'recipes', label: t('cart.by_recipe'), icon: 'book-open-variant' },
          { value: 'to_buy', label: t('cart.to_buy'), icon: 'format-list-checks' },
        ]}
      />

      {setChecked.isError && <HelperText type="error">{t('common.error')}</HelperText>}

      {view === 'recipes' ? (
        cart.data.map((recipe) => (
          <Card key={recipe.id} mode="outlined">
            <Card.Content style={styles.card}>
              <View style={styles.titleRow}>
                <View style={styles.flex}>
                  <View style={styles.nameRow}>
                    <Text variant="titleMedium" style={styles.name}>
                      {recipe.name}
                    </Text>
                    {recipe.cart_items.length > 0 && recipe.cart_items.every((item) => item.checked) && (
                      <View accessible role="img" accessibilityLabel={t('cart.all_done')}>
                        <Icon source="check-circle" size={20} color={theme.colors.primary} />
                      </View>
                    )}
                  </View>
                  {recipe.cart_items.length > 0 && (
                    <Text variant="labelMedium">
                      {t('cart.checked', {
                        done: recipe.cart_items.filter((item) => item.checked).length,
                        total: recipe.cart_items.length,
                      })}
                    </Text>
                  )}
                </View>
                {recipe.recipe_id && (
                  <IconButton
                    icon="open-in-new"
                    accessibilityLabel={`${t('inspiration.open_recipe')}: ${recipe.name}`}
                    onPress={() =>
                      // withAnchor: put the recipe list under it, so the recipe page has a back button.
                      router.push(
                        { pathname: '/recipes/[id]', params: { id: recipe.recipe_id! } },
                        { withAnchor: true },
                      )
                    }
                  />
                )}
                <IconButton
                  icon="delete-outline"
                  accessibilityLabel={`${t('cart.remove')}: ${recipe.name}`}
                  onPress={() => setRemoval(recipe)}
                />
              </View>
              {recipe.cart_items.length === 0 ? (
                <Text variant="bodyMedium">{t('recipe.no_ingredients')}</Text>
              ) : (
                <View>
                  {recipe.cart_items.map((item) =>
                    row(item.id, [item.id], item, item.checked),
                  )}
                </View>
              )}
            </Card.Content>
          </Card>
        ))
      ) : (
        <>
          {missing.length > 0 && (
            <Card mode="outlined">
              <Card.Content>
                {missing.map((line) => row(line.key, line.ids, line, false))}
              </Card.Content>
            </Card>
          )}
          {bought.length > 0 && (
            <Card mode="outlined">
              <Card.Title title={t('cart.bought')} titleVariant="titleMedium" />
              <Card.Content>
                {bought.map((line) => row(line.key, line.ids, line, true))}
              </Card.Content>
            </Card>
          )}
        </>
      )}

      <Button icon="cart-remove" onPress={() => setRemoval('all')} style={styles.clear}>
        {t('cart.clear')}
      </Button>

      <ConfirmDialog
        visible={removal !== null}
        title={removal === 'all' ? t('cart.clear') : t('cart.remove')}
        message={
          removal === 'all' ? t('cart.clear_confirm') : t('cart.remove_confirm', { name: removal?.name ?? '' })
        }
        confirmLabel={t('common.delete')}
        destructive
        busy={remove.isPending}
        error={remove.isError ? t('common.error') : null}
        onConfirm={confirmRemoval}
        onDismiss={closeDialog}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: { padding: 24 },
  empty: { alignItems: 'center', gap: 16, paddingVertical: 24 },
  center: { textAlign: 'center' },
  card: { gap: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { flexShrink: 1 },
  checkItem: { paddingHorizontal: 0, paddingVertical: 2 },
  label: { textAlign: 'left' },
  done: { textDecorationLine: 'line-through', opacity: 0.6 },
  clear: { alignSelf: 'flex-start' },
});
