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

const GLYPHS: Record<string, number> = { '¼': 0.25, '⅓': 1 / 3, '½': 0.5, '⅔': 2 / 3, '¾': 0.75 };

/**
 * Parses what people type as a quantity. Accepts "2", "1,5", "1.5", "½",
 * "1½", "1 ½", "1/2" and "1 1/2". Returns null for anything else
 * (including empty input and negative numbers).
 */
export function parseQuantity(input: string): number | null {
  const s = input.trim().replace(',', '.');
  if (s === '') return null;

  let match = /^(\d*)\s*([¼⅓½⅔¾])$/.exec(s);
  if (match) return (match[1] ? Number(match[1]) : 0) + GLYPHS[match[2]];

  match = /^(?:(\d+)\s+)?(\d+)\/(\d+)$/.exec(s);
  if (match) {
    const denominator = Number(match[3]);
    if (denominator === 0) return null;
    return (match[1] ? Number(match[1]) : 0) + Number(match[2]) / denominator;
  }

  if (/^\d+(\.\d+)?$/.test(s)) return Number(s);
  return null;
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

export type AgeUnit = 'now' | 'minute' | 'hour' | 'day' | 'week' | 'month' | 'year';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const AGE_UNITS: [AgeUnit, number][] = [
  ['year', 365 * DAY],
  ['month', 30 * DAY],
  ['week', 7 * DAY],
  ['day', DAY],
  ['hour', 60 * MINUTE],
  ['minute', MINUTE],
];

/** How old something is, in the largest whole unit; 'now' under a minute (or with a slow device clock). */
export function age(createdAt: string, now: number): { unit: AgeUnit; count: number } {
  const elapsed = now - Date.parse(createdAt);
  for (const [unit, size] of AGE_UNITS) {
    if (elapsed >= size) return { unit, count: Math.floor(elapsed / size) };
  }
  return { unit: 'now', count: 0 };
}
