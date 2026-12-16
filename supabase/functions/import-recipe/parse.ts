// Turns a recipe web page into the fields of a Kukta recipe. Pure functions (no imports),
// so they can be tried outside of Deno too.
//
// The page's schema.org JSON-LD "Recipe" block is the main source. nosalty.hu rounds the
// quantities there to whole numbers (½ paprika becomes "0 db"), so for its ingredient list
// the visible HTML list is read as well, which has the exact amounts.

export type ParsedIngredient = {
  quantity: number | null;
  unit_code: string | null;
  name: string;
  note: string;
};

export type ParsedRecipe = {
  name: string;
  description: string;
  instructions: string;
  servings: number | null;
  image_url: string | null;
  ingredients: ParsedIngredient[];
};

/** Longer spellings of the unit codes the app knows; any other unit is kept as written. */
const UNIT_ALIASES: Record<string, string> = {
  gramm: 'g',
  gr: 'g',
  dekagramm: 'dkg',
  deka: 'dkg',
  kilogramm: 'kg',
  kilo: 'kg',
  milliliter: 'ml',
  centiliter: 'cl',
  deciliter: 'dl',
  liter: 'l',
  evőkanál: 'ek',
  teáskanál: 'tk',
  kávéskanál: 'kk',
  darab: 'db',
};
const KNOWN_UNITS = new Set([
  'g', 'dkg', 'kg', 'ml', 'cl', 'dl', 'l', 'kk', 'tk', 'ek', 'bogre', 'csipet', 'db', 'gerezd',
  'fej', 'szelet', 'marek', 'csomag', 'doboz', 'csokor',
]);
const MAX_UNIT_LENGTH = 30; // recipe_ingredients.unit_code limit

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decodeEntities(s: string) {
  return s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (whole, dec, hex, name) => {
    if (dec || hex) {
      const code = dec ? Number(dec) : parseInt(hex, 16);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    }
    return ENTITIES[String(name).toLowerCase()] ?? whole;
  });
}

/** HTML fragment to plain, single-spaced text. */
function text(html: string) {
  return decodeEntities(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

// --- JSON-LD ---------------------------------------------------------------------------

type Json = Record<string, unknown>;

function isRecipe(node: Json) {
  const type = node['@type'];
  return type === 'Recipe' || (Array.isArray(type) && type.includes('Recipe'));
}

function findRecipe(node: unknown): Json | null {
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findRecipe(item);
      if (found) return found;
    }
  } else if (node && typeof node === 'object') {
    const obj = node as Json;
    if (isRecipe(obj)) return obj;
    return findRecipe(obj['@graph']);
  }
  return null;
}

function jsonLdRecipe(html: string): Json | null {
  for (const match of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const found = findRecipe(JSON.parse(match[1]));
      if (found) return found;
    } catch {
      // Not valid JSON: try the next block.
    }
  }
  return null;
}

function str(value: unknown): string {
  return typeof value === 'string' ? text(value) : '';
}

function steps(value: unknown): string[] {
  if (typeof value === 'string') {
    // Some sites put the steps in one string, one per line.
    return decodeEntities(value.replace(/<(?:br|\/p|\/li)\s*\/?>/gi, '\n').replace(/<[^>]*>/g, ' '))
      .split(/\r?\n/)
      .map((line) => line.replace(/\s+/g, ' ').trim())
      .filter(Boolean);
  }
  if (Array.isArray(value)) return value.flatMap(steps);
  if (value && typeof value === 'object') {
    const obj = value as Json;
    if (obj.itemListElement) return steps(obj.itemListElement); // HowToSection
    return steps(obj.text ?? obj.name); // HowToStep
  }
  return [];
}

function servings(value: unknown): number | null {
  const first = Array.isArray(value) ? value[0] : value;
  const match = /\d+/.exec(String(first ?? ''));
  const n = match ? Number(match[0]) : 0;
  return n >= 1 && n <= 9999 ? n : null;
}

function imageUrl(value: unknown): string | null {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    // The biggest of several sizes.
    const sized = value.map((v) => ({ url: imageUrl(v), width: Number((v as Json)?.width) || 0 }));
    return sized.filter((s) => s.url).sort((a, b) => b.width - a.width)[0]?.url ?? null;
  }
  if (value && typeof value === 'object') return imageUrl((value as Json).url);
  return null;
}

// --- Ingredients -----------------------------------------------------------------------

const GLYPHS: Record<string, number> = { '¼': 0.25, '⅓': 1 / 3, '½': 0.5, '⅔': 2 / 3, '¾': 0.75 };
const AMOUNT = /^(\d+\s*\/\s*\d+|\d+(?:[.,]\d+)?\s*[¼⅓½⅔¾]?|[¼⅓½⅔¾])\s*(.*)$/;

function amountNumber(raw: string): number | null {
  const s = raw.replace(/\s+/g, '').replace(',', '.');
  const fraction = /^(\d+)\/(\d+)$/.exec(s);
  if (fraction) return Number(fraction[2]) === 0 ? null : Number(fraction[1]) / Number(fraction[2]);
  const glyph = /^(\d*)([¼⅓½⅔¾])$/.exec(s);
  if (glyph) return (glyph[1] ? Number(glyph[1]) : 0) + GLYPHS[glyph[2]];
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function unitCode(word: string): string {
  const lower = word.toLowerCase();
  return UNIT_ALIASES[lower] ?? lower;
}

/** "(felkockázva)" to "felkockázva". */
function cleanNote(s: string) {
  return s.replace(/^\(\s*(.*?)\s*\)$/, '$1').trim();
}

/** The amount shown before an ingredient: "2 db", "0.5 db", "1 púpozott ek", "ízlés szerint". */
function fromAmount(amount: string, name: string, note: string): ParsedIngredient {
  const match = AMOUNT.exec(amount);
  if (!match) return { quantity: null, unit_code: null, name, note: [amount, note].filter(Boolean).join(', ') };

  // "púpozott ek", "nagy fej": the last word is the unit, the words before it describe the amount.
  const words = match[2].split(' ').filter(Boolean);
  const last = words.length > 1 ? unitCode(words[words.length - 1]) : '';
  const split = KNOWN_UNITS.has(last);
  const unit = split ? last : unitCode(words.join(' '));
  const tooLong = unit.length > MAX_UNIT_LENGTH;
  return {
    quantity: amountNumber(match[1]),
    unit_code: unit && !tooLong ? unit : null,
    name,
    note: [split ? words.slice(0, -1).join(' ') : '', tooLong ? match[2] : '', note].filter(Boolean).join(', '),
  };
}

/** One JSON-LD line: "70 dkg Csirkezúza", "2 db Vöröshagyma felkockázva", "Só". */
function fromLine(line: string): ParsedIngredient {
  const clean = text(line);
  const match = AMOUNT.exec(clean);
  if (!match) return { quantity: null, unit_code: null, name: clean, note: '' };
  const [first, ...others] = match[2].split(' ');
  const unit = unitCode(first);
  const isUnit = KNOWN_UNITS.has(unit) && others.length > 0;
  return {
    quantity: amountNumber(match[1]),
    unit_code: isUnit ? unit : null,
    name: (isUnit ? others : match[2].split(' ')).join(' '),
    note: '',
  };
}

/**
 * The visible ingredient list of nosalty.hu: optional group titles ("A tésztához") and lists of
 * <li><span>amount</span><a>name</a><span>note</span></li>. The group goes into the note.
 */
function nosaltyList(html: string): ParsedIngredient[] {
  const start = html.indexOf('id="ingredients"');
  if (start < 0) return [];
  const container = /<div[^>]*class="m-list[ "][^>]*>/i.exec(html.slice(start));
  if (!container) return [];
  const rest = html.slice(start + container.index + container[0].length);
  // The groups follow each other directly; whatever comes after them is something else.
  const blocks = /^(?:\s*(?:<h[2-4]\b[\s\S]*?<\/h[2-4]>|<ul\b[\s\S]*?<\/ul>))+/i.exec(rest)?.[0] ?? '';

  // A single titled list needs no group note.
  const grouped = (blocks.match(/<h[2-4]\b/gi) ?? []).length > 1;
  const result: ParsedIngredient[] = [];
  let group = '';
  for (const block of blocks.matchAll(/<h[2-4]\b[\s\S]*?<\/h[2-4]>|<ul\b[\s\S]*?<\/ul>/gi)) {
    if (/^<h/i.test(block[0])) {
      const title = text(block[0]);
      group = grouped ? title.charAt(0).toLowerCase() + title.slice(1) : '';
      continue;
    }
    for (const item of block[0].matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)) {
      const link = /<a\b[^>]*>([\s\S]*?)<\/a>/i.exec(item[1]);
      if (!link) {
        const whole = text(item[1]);
        if (whole) result.push({ quantity: null, unit_code: null, name: whole, note: group });
        continue;
      }
      const before = text(item[1].slice(0, link.index));
      const after = [cleanNote(text(item[1].slice(link.index + link[0].length))), group].filter(Boolean).join(', ');
      const name = text(link[1]);
      if (!name) continue;
      result.push(before ? fromAmount(before, name, after) : { quantity: null, unit_code: null, name, note: after });
    }
  }
  return result;
}

// --- Entry point -----------------------------------------------------------------------

export function parseRecipePage(html: string): ParsedRecipe | null {
  const recipe = jsonLdRecipe(html);
  if (!recipe) return null;

  const name = str(recipe.name);
  if (!name) return null;

  const lines = (Array.isArray(recipe.recipeIngredient) ? recipe.recipeIngredient : []).filter(
    (l): l is string => typeof l === 'string' && l.trim() !== '',
  );
  // The HTML list is trusted only when it matches the structured data line by line.
  const visible = nosaltyList(html);
  const ingredients = visible.length > 0 && visible.length === lines.length ? visible : lines.map(fromLine);

  return {
    name,
    description: str(recipe.description),
    instructions: steps(recipe.recipeInstructions).join('\n\n'),
    servings: servings(recipe.recipeYield),
    image_url: imageUrl(recipe.image),
    ingredients: ingredients.filter((i) => i.name !== ''),
  };
}
