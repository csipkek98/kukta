import { describe, expect, it } from 'vitest';

import { parseRecipePage } from '../supabase/functions/import-recipe/parse';

const page = (ld: unknown, body = '') =>
  `<html><head><script type="application/ld+json">${JSON.stringify(ld)}</script></head><body>${body}</body></html>`;

describe('parseRecipePage', () => {
  it('returns null without a Recipe block or name', () => {
    expect(parseRecipePage('<html></html>')).toBeNull();
    expect(parseRecipePage(page({ '@type': 'Article', name: 'x' }))).toBeNull();
    expect(parseRecipePage(page({ '@type': 'Recipe' }))).toBeNull();
    expect(parseRecipePage('<script type="application/ld+json">{bad</script>')).toBeNull();
  });

  it('reads a Recipe nested in @graph', () => {
    const r = parseRecipePage(
      page({
        '@graph': [
          { '@type': 'WebSite' },
          {
            '@type': ['Recipe'],
            name: 'Csirkepaprikás &amp; nokedli',
            description: '<p>Finom</p>',
            recipeYield: ['4', '4 adag'],
            image: [
              { url: 'https://x/small.jpg', width: 100 },
              { url: 'https://x/big.jpg', width: 900 },
            ],
            recipeInstructions: [
              { '@type': 'HowToStep', text: 'Pirítsd meg.' },
              { '@type': 'HowToSection', itemListElement: [{ text: 'Főzd meg.' }] },
            ],
            recipeIngredient: ['70 dkg Csirkezúza', '2 db Vöröshagyma', '½ tk Só', 'Bors'],
          },
        ],
      }),
    );
    expect(r).toMatchObject({
      name: 'Csirkepaprikás & nokedli',
      description: 'Finom',
      servings: 4,
      image_url: 'https://x/big.jpg',
      instructions: 'Pirítsd meg.\n\nFőzd meg.',
    });
    expect(r!.ingredients).toEqual([
      { quantity: 70, unit_code: 'dkg', name: 'Csirkezúza', note: '' },
      { quantity: 2, unit_code: 'db', name: 'Vöröshagyma', note: '' },
      { quantity: 0.5, unit_code: 'tk', name: 'Só', note: '' },
      { quantity: null, unit_code: null, name: 'Bors', note: '' },
    ]);
  });

  it('splits string instructions by line and rejects out-of-range servings', () => {
    const r = parseRecipePage(
      page({ '@type': 'Recipe', name: 'X', recipeYield: '0', recipeInstructions: 'Egy<br>Kettő\nHárom' }),
    );
    expect(r!.servings).toBeNull();
    expect(r!.instructions).toBe('Egy\n\nKettő\n\nHárom');
  });

  it('prefers the visible nosalty list when it matches line by line, with groups as notes', () => {
    const list = `<div id="ingredients"><div class="m-list x">
      <h3>A tésztához</h3><ul><li><span>0.5 db</span><a>paprika</a><span>(felkockázva)</span></li></ul>
      <h3>A szószhoz</h3><ul><li><span>1 púpozott ek</span><a>liszt</a></li></ul></div></div>`;
    const r = parseRecipePage(
      page({ '@type': 'Recipe', name: 'X', recipeIngredient: ['0 db paprika', '1 ek liszt'] }, list),
    );
    expect(r!.ingredients).toEqual([
      { quantity: 0.5, unit_code: 'db', name: 'paprika', note: 'felkockázva, a tésztához' },
      { quantity: 1, unit_code: 'ek', name: 'liszt', note: 'púpozott, a szószhoz' },
    ]);
  });

  it('falls back to JSON-LD lines when the HTML list length differs', () => {
    const list = `<div id="ingredients"><div class="m-list "><ul><li><span>1 db</span><a>tojás</a></li></ul></div></div>`;
    const r = parseRecipePage(
      page({ '@type': 'Recipe', name: 'X', recipeIngredient: ['1 db tojás', '2 g só'] }, list),
    );
    expect(r!.ingredients.map((i) => i.name)).toEqual(['tojás', 'só']);
  });
});
