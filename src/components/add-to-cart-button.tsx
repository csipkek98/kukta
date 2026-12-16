import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Button, HelperText } from 'react-native-paper';

import { useAddToCart, useCart } from '@/hooks/use-cart';
import { useIsReadOnly } from '@/hooks/use-cookbooks';
import { useT } from '@/i18n/i18n';

/** "Into cart"; once the recipe is in the cart it leads there instead. */
export function AddToCartButton({ recipeId }: { recipeId: string }) {
  const t = useT();
  const cart = useCart();
  const add = useAddToCart();
  const readOnly = useIsReadOnly();
  const inCart = cart.data?.some((recipe) => recipe.recipe_id === recipeId);
  // An error belongs to the recipe it happened on (the random recipe changes in place).
  const failed = add.isError && add.variables === recipeId;

  if (readOnly) return null;

  return (
    <View style={styles.wrap}>
      {inCart ? (
        <Button mode="outlined" icon="cart-check" onPress={() => router.push('/cart')}>
          {t('cart.in_cart')}
        </Button>
      ) : (
        <Button
          mode="contained"
          icon="cart-plus"
          loading={add.isPending}
          disabled={add.isPending}
          onPress={() => add.mutate(recipeId)}>
          {t('cart.add')}
        </Button>
      )}
      {failed && <HelperText type="error">{t('cart.add_failed')}</HelperText>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'flex-start' },
});
