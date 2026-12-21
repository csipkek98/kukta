import { describe, expect, it } from 'vitest';

import { age, formatIngredient, formatQuantity, parseQuantity } from '../src/lib/format';

describe('formatQuantity', () => {
  it('returns an empty string for missing values', () => {
    expect(formatQuantity(null)).toBe('');
    expect(formatQuantity(undefined)).toBe('');
    expect(formatQuantity('')).toBe('');
  });
  it('uses glyphs for common fractions', () => {
    expect(formatQuantity(0.5)).toBe('½');
    expect(formatQuantity(1.5)).toBe('1½');
    expect(formatQuantity(0.25)).toBe('¼');
    expect(formatQuantity(1 / 3)).toBe('⅓');
    expect(formatQuantity(2.75)).toBe('2¾');
  });
  it('uses a decimal comma and drops trailing zeros', () => {
    expect(formatQuantity(0.2)).toBe('0,2');
    expect(formatQuantity(1200)).toBe('1200');
    expect(formatQuantity(2.5)).toBe('2½');
    expect(formatQuantity(1.125)).toBe('1,13');
  });
  it('accepts numeric strings and passes through non-numbers', () => {
    expect(formatQuantity('0.5')).toBe('½');
    expect(formatQuantity('abc')).toBe('abc');
  });
});

describe('parseQuantity', () => {
  it.each([
    ['2', 2],
    ['1,5', 1.5],
    ['1.5', 1.5],
    ['½', 0.5],
    ['1½', 1.5],
    ['1 ½', 1.5],
    ['1/2', 0.5],
    ['1 1/2', 1.5],
    ['  3  ', 3],
  ])('parses %j', (input, expected) => {
    expect(parseQuantity(input)).toBeCloseTo(expected);
  });
  it.each(['', '  ', 'abc', '-1', '1/0', '1,2,3', '½½'])('rejects %j', (input) => {
    expect(parseQuantity(input)).toBeNull();
  });
  it('round-trips with formatQuantity', () => {
    for (const n of [0.25, 0.5, 0.75, 1.5, 3, 2.25]) {
      expect(parseQuantity(formatQuantity(n))).toBeCloseTo(n);
    }
  });
});

describe('formatIngredient', () => {
  it('joins quantity, unit, name and note', () => {
    expect(
      formatIngredient({ quantity: 1.5, name: 'liszt', note: 'átszitálva' }, 'kg'),
    ).toBe('1½ kg liszt (átszitálva)');
  });
  it('skips missing parts', () => {
    expect(formatIngredient({ quantity: null, name: 'só', note: null }, null)).toBe('só');
    expect(formatIngredient({ quantity: 2, name: 'tojás', note: '' }, null)).toBe('2 tojás');
  });
});

describe('age', () => {
  const now = Date.parse('2026-12-21T12:00:00Z');
  const ago = (seconds: number) => age(new Date(now - seconds * 1000).toISOString(), now);

  it('uses the largest whole unit', () => {
    expect(ago(59)).toEqual({ unit: 'now', count: 0 });
    expect(ago(60)).toEqual({ unit: 'minute', count: 1 });
    expect(ago(3600)).toEqual({ unit: 'hour', count: 1 });
    expect(ago(2 * 86400)).toEqual({ unit: 'day', count: 2 });
    expect(ago(21 * 86400)).toEqual({ unit: 'week', count: 3 });
    expect(ago(65 * 86400)).toEqual({ unit: 'month', count: 2 });
    expect(ago(800 * 86400)).toEqual({ unit: 'year', count: 2 });
  });
  it('treats a time in the future as now', () => {
    expect(ago(-30)).toEqual({ unit: 'now', count: 0 });
  });
});
