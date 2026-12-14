const FRACTIONS: [number, string][] = [
  [0.25, '¼'],
  [1 / 3, '⅓'],
  [0.5, '½'],
  [2 / 3, '⅔'],
  [0.75, '¾'],
];

/**
 * Hungarian quantity: decimal comma, common fractions as glyphs.
 * 0.5 → "½", 1.5 → "1½", 0.2 → "0,2", 1200 → "1200".
 */
export function formatQuantity(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '';
  const n = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(n)) return String(value);

  const whole = Math.floor(n);
  const rest = n - whole;
  const fraction = FRACTIONS.find(([f]) => Math.abs(rest - f) < 0.01);
  if (rest > 0.0001 && fraction) {
    return `${whole > 0 ? whole : ''}${fraction[1]}`;
  }
  return Number(n.toFixed(2)).toString().replace('.', ',');
}

/** "1,5 kg liszt (átszitálva)" — label is the unit's display text. */
export function formatIngredient(
  ingredient: { quantity: number | string | null; name: string; note: string | null },
  unitLabel: string | null,
): string {
  const amount = [formatQuantity(ingredient.quantity), unitLabel].filter(Boolean).join(' ');
  const main = [amount, ingredient.name].filter(Boolean).join(' ');
  return ingredient.note ? `${main} (${ingredient.note})` : main;
}
