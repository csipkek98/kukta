/** Scales an ingredient quantity from the recipe's servings to the wanted servings. Null stays null. */
export function scaleQuantity(
  quantity: number | string | null,
  baseServings: number,
  servings: number,
): number | string | null {
  if (quantity === null || quantity === '') return quantity;
  const n = typeof quantity === 'string' ? Number(quantity) : quantity;
  if (!Number.isFinite(n) || baseServings <= 0) return quantity;
  return (n * servings) / baseServings;
}
