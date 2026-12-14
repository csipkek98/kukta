/** One line of the shopping list: the same ingredient across the recipes in the cart. */
export type ShoppingLine = {
  key: string;
  /** The cart items behind this line; ticking the line ticks all of them. */
  ids: string[];
  name: string;
  quantity: number | null;
  unit_code: string | null;
  /** The distinct notes of the merged items. */
  note: string | null;
};

type Item = {
  id: string;
  quantity: number | null;
  unit_code: string | null;
  name: string;
  note: string | null;
};

/**
 * Merges items with the same name and unit and adds up their quantities.
 * Items without a quantity stay on their own line ("só" next to "1 kk só").
 * Units are not converted: 500 g and 1 kg remain two lines.
 */
export function mergeItems(items: Item[]): ShoppingLine[] {
  const lines = new Map<string, ShoppingLine & { notes: Set<string> }>();
  for (const item of items) {
    const name = item.name.trim();
    const key = JSON.stringify([name.toLocaleLowerCase('hu'), item.unit_code, item.quantity == null]);
    let line = lines.get(key);
    if (!line) {
      line = { key, ids: [], name, quantity: null, unit_code: item.unit_code, note: null, notes: new Set() };
      lines.set(key, line);
    }
    line.ids.push(item.id);
    if (item.quantity != null) line.quantity = (line.quantity ?? 0) + Number(item.quantity);
    if (item.note) line.notes.add(item.note);
  }
  return [...lines.values()]
    .map(({ notes, ...line }) => ({ ...line, note: [...notes].join(', ') || null }))
    .sort((a, b) => a.name.localeCompare(b.name, 'hu'));
}
