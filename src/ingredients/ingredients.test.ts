import { describe, expect, it } from 'vitest';
import { findProduct, ingredientName, normalizeIngredient, PRODUCTS, toBuyUnit } from './ingredients';
import { AISLES } from './catalog';

describe('catalog', () => {
  it('has valid aisles, units and links, and every name only once', () => {
    const seen = new Map<string, string>();
    for (const p of PRODUCTS) {
      expect(Object.keys(AISLES)).toContain(p.aisle);
      expect(['g', 'ml', 'pc', 'can', 'pack', 'bunch', 'clove', 'leaf']).toContain(p.buy);
      if (p.partOf) expect(PRODUCTS.some((q) => q.name === p.partOf)).toBe(true);
      if (p.canned) expect(PRODUCTS.some((q) => q.name === p.canned && q.buy === 'can')).toBe(true);
      for (const n of [p.name, p.plural, ...p.aliases].filter(Boolean).map((n) => n!.toLowerCase())) {
        expect(seen.get(n) ?? p.name, `"${n}" in ${p.name} and ${seen.get(n)}`).toBe(p.name);
        seen.set(n, p.name);
      }
    }
  });
});

describe('findProduct', () => {
  it.each([
    ['Eier', 'Ei'],
    ['sehr frische Eier', 'Ei'],
    ['Eier, zimmerwarm', 'Ei'],
    ['festkochende Kartoffeln', 'Kartoffel'],
    ['Weizenmehl (Type 405)', 'Mehl'],
    ['Milch/Schlagsahne', 'Milch'],
    ['Feta am Stück', 'Feta'],
    ['gekochter Reis vom Vortag', 'Reis'],
    ['Bio-Zitrone', 'Zitrone'],
    ['Weißer Pfeffer', 'weißer Pfeffer'],
    ['Rotweinessig', 'Rotweinessig'],
  ])('%s is %s', (name, product) => {
    expect(findProduct(name)?.name).toBe(product);
  });

  it('does not guess unknown ingredients', () => {
    expect(findProduct('Parmesanrinde')).toBeUndefined();
    expect(findProduct('Drachenfrucht')).toBeUndefined();
  });
});

describe('normalizeIngredient', () => {
  it('keeps one product per entry, in the catalog spelling, descriptions in the note', () => {
    expect(normalizeIngredient({ name: 'Eier, zimmerwarm', amount: 3, unit: 'pc' })).toEqual([{ name: 'Ei', amount: 3, unit: 'pc', note: 'zimmerwarm' }]);
    expect(normalizeIngredient({ name: 'Milch/Schlagsahne', amount: 1, unit: 'tbsp' })).toEqual([{ name: 'Milch', amount: 1, unit: 'tbsp', note: 'oder Schlagsahne' }]);
    expect(normalizeIngredient({ name: 'Sahne oder Milch', amount: 2, unit: 'tbsp', note: 'optional' })).toEqual([
      { name: 'Schlagsahne', amount: 2, unit: 'tbsp', note: 'oder Milch, optional' },
    ]);
    expect(normalizeIngredient({ name: 'Kartoffeln (festkochend)', amount: 1, unit: 'kg' })).toEqual([{ name: 'Kartoffel', amount: 1, unit: 'kg', note: 'festkochend' }]);
    expect(normalizeIngredient({ name: 'Knoblauchzehe', amount: 2, unit: 'pc' })).toEqual([{ name: 'Knoblauch', amount: 2, unit: 'clove' }]);
    expect(normalizeIngredient({ name: 'Feta am Stück', amount: 200, unit: 'g' })).toEqual([{ name: 'Feta', amount: 200, unit: 'g', note: 'am Stück' }]);
  });

  it('splits lists without an amount into separate entries', () => {
    expect(normalizeIngredient({ name: 'Salz und Pfeffer', group: 'Soße' })).toEqual([
      { name: 'Salz', group: 'Soße' },
      { name: 'Pfeffer', group: 'Soße' },
    ]);
    expect(normalizeIngredient({ name: 'Salz, Pfeffer, Zucker' }).map((i) => i.name)).toEqual(['Salz', 'Pfeffer', 'Zucker']);
    // With an amount the split is unclear: leave it.
    expect(normalizeIngredient({ name: 'TK-Erbsen und Möhren', amount: 300, unit: 'g' })[0]!.name).toBe('TK-Erbsen und Möhren');
  });

  it('leaves unknown names alone apart from the note', () => {
    expect(normalizeIngredient({ name: 'Parmesanrinde', amount: 1, unit: 'pc' })).toEqual([{ name: 'Parmesanrinde', amount: 1, unit: 'pc' }]);
    expect(normalizeIngredient({ name: 'Drachenfrucht, reif' })).toEqual([{ name: 'Drachenfrucht', note: 'reif' }]);
  });
});

describe('ingredientName', () => {
  it('uses the plural when the amount needs it', () => {
    expect(ingredientName('Ei', 1, 'pc')).toBe('Ei');
    expect(ingredientName('Ei', 3, 'pc')).toBe('Eier');
    expect(ingredientName('Zwiebel', 200, 'g')).toBe('Zwiebeln');
    expect(ingredientName('Zwiebel', 0.5, undefined)).toBe('Zwiebel');
    expect(ingredientName('Zwiebel', undefined, undefined)).toBe('Zwiebel');
    expect(ingredientName('Mehl', 500, 'g')).toBe('Mehl');
    expect(ingredientName('sehr frische Eier', 2, 'pc')).toBe('sehr frische Eier');
  });
});

describe('toBuyUnit', () => {
  const p = (name: string) => findProduct(name)!;
  it('converts recipe units into shopping units', () => {
    expect(toBuyUnit(p('Milch'), 2, 'tbsp')).toBe(30);
    expect(toBuyUnit(p('Mehl'), 0.5, 'kg')).toBe(500);
    expect(toBuyUnit(p('Kartoffel'), 2, 'pc')).toBe(300);
    expect(toBuyUnit(p('gehackte Tomaten'), 800, 'g')).toBe(2);
    expect(toBuyUnit(p('Ei'), 3, undefined)).toBe(3);
    expect(toBuyUnit(p('Ei'), 1, 'cup')).toBeUndefined();
  });
});
