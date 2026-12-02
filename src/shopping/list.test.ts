import { describe, expect, it } from 'vitest';
import type { PlanEntry, Recipe } from '../db/db';
import { aisleOf, buildShoppingList, ingredientKey, isStaple, shoppingText } from './list';

const recipe = (id: number, servings: number, ingredients: Recipe['ingredients']): Recipe =>
  ({ id, title: `R${id}`, servings, ingredients, steps: [], category: 'main', prepMinutes: 0, cookMinutes: 0, difficulty: 1, tags: [], cookbookIds: [], createdAt: 0 }) as Recipe;
const entry = (recipeId: number, servings: number, day = 0, meal: PlanEntry['meal'] = 'abend'): PlanEntry => ({ id: 0, planId: 1, day, meal, recipeId, servings, order: 0 });
const plan = { days: [0, 1, 2, 3, 4, 5, 6], meals: ['fruehstueck', 'mittag', 'abend'] as PlanEntry['meal'][] };
const list = (...recipes: Recipe[]) => {
  const map = new Map(recipes.map((r) => [r.id, r]));
  return buildShoppingList(plan, recipes.map((r) => entry(r.id, r.servings)), map);
};
const line = (lines: ReturnType<typeof list>, key: string) => lines.find((l) => l.key === key);

describe('ingredientKey', () => {
  it('uses the catalog product, otherwise the name without notes and brackets', () => {
    expect(ingredientKey('Pecorino Romano, fein gerieben')).toBe('pecorino');
    expect(ingredientKey('Haferflocken (zart)')).toBe('haferflocken');
    expect(ingredientKey('Eier')).toBe('ei');
    expect(ingredientKey('sehr frische Eier')).toBe('ei');
    expect(ingredientKey('Parmesanrinde, ein Stück')).toBe('parmesanrinde');
  });
});

describe('isStaple', () => {
  it('marks salt, pepper, oil and spices, not peppers', () => {
    expect(['salz', 'schwarzer pfeffer', 'olivenöl', 'neutrales öl', 'majoran'].every(isStaple)).toBe(true);
    expect(isStaple('rote paprika')).toBe(false);
    expect(isStaple('spaghetti')).toBe(false);
  });
});

describe('buildShoppingList', () => {
  const recipes = new Map([
    [1, recipe(1, 2, [{ name: 'Spaghetti', amount: 200, unit: 'g' }, { name: 'Eier', amount: 2, unit: 'pc' }, { name: 'Salz' }])],
    [2, recipe(2, 4, [{ name: 'Spaghetti', amount: 1, unit: 'kg' }, { name: 'Ei', amount: 1, unit: 'pc' }, { name: 'Milch', amount: 0.5, unit: 'l' }])],
    [3, recipe(3, 2, [{ name: 'Milch', amount: 600, unit: 'ml' }, { name: 'Knoblauch', amount: 2, unit: 'clove' }, { name: 'Knoblauchzehe', amount: 1, unit: 'pc' }])],
  ]);

  it('scales to servings, merges names and converts units', () => {
    const lines = buildShoppingList(plan, [entry(1, 4), entry(2, 2), entry(3, 2)], recipes);
    // 400 g + 500 g
    expect(line(lines, 'spaghetti')!.quantity).toBe('900 g');
    // 4 + 0.5 eggs: you buy whole eggs.
    expect(line(lines, 'ei')).toMatchObject({ name: 'Eier', quantity: '5' });
    // 250 ml + 600 ml
    expect(line(lines, 'milch')!.quantity).toBe('850 ml');
    expect(line(lines, 'knoblauch')!.quantity).toBe('3 Zehen');
    expect(line(lines, 'salz')).toMatchObject({ quantity: '', staple: true, recipes: ['R1'] });
    expect(line(lines, 'spaghetti')!.recipes).toEqual(['R1', 'R2']);
  });

  it('shows kg and l from 1000 on', () => {
    const lines = buildShoppingList(plan, [entry(2, 8), entry(3, 2)], recipes);
    expect(line(lines, 'spaghetti')!.quantity).toBe('2 kg');
    expect(line(lines, 'milch')!.quantity).toBe('1,6 l');
  });

  it('skips hidden days and meals and sorts by aisle, then name', () => {
    const lines = buildShoppingList({ days: [0], meals: ['abend'] }, [entry(1, 2), entry(2, 4, 3), entry(3, 2, 0, 'mittag')], recipes);
    expect(lines.map((l) => [l.aisle, l.name])).toEqual([
      ['dairy', 'Eier'],
      ['dry', 'Spaghetti'],
      ['spices', 'Salz'],
    ]);
  });

  it('turns spoons, yolks and cans into what you buy', () => {
    const lines = list(
      recipe(1, 4, [
        { name: 'Ei', amount: 6, unit: 'pc' },
        { name: 'Eigelb', amount: 3, unit: 'pc' },
        { name: 'Milch', amount: 1, unit: 'tbsp', note: 'oder Schlagsahne' },
        { name: 'Milch', amount: 250, unit: 'ml' },
        { name: 'Tomate', amount: 0.5, unit: 'can' },
        { name: 'gehackte Tomaten', amount: 400, unit: 'g' },
        { name: 'Tomate', amount: 500, unit: 'g' },
      ]),
      recipe(2, 2, [
        { name: 'Eigelb', amount: 2, unit: 'pc' },
        { name: 'Eiweiß', amount: 2, unit: 'pc' },
      ]),
    );
    // 6 eggs + 3 yolks, plus 2 eggs split into yolk and white in the other recipe.
    expect(line(lines, 'ei')).toMatchObject({ name: 'Eier', quantity: '11' });
    expect(line(lines, 'eigelb')).toBeUndefined();
    // 1 EL = 15 ml
    expect(line(lines, 'milch')!.quantity).toBe('270 ml');
    // Half a can and 400 g of canned tomatoes are 2 cans; fresh tomatoes stay separate.
    expect(line(lines, 'gehackte tomaten')).toMatchObject({ quantity: '2 Dosen', aisle: 'cans' });
    expect(line(lines, 'tomate')).toMatchObject({ name: 'Tomaten', quantity: '500 g', aisle: 'produce' });
  });

  it('leaves water out and gives spices no gram figure', () => {
    const lines = list(recipe(1, 2, [{ name: 'Wasser', amount: 500, unit: 'ml' }, { name: 'Majoran', amount: 1, unit: 'tsp' }, { name: 'Olivenöl', amount: 3, unit: 'tbsp' }]));
    expect(line(lines, 'wasser')).toBeUndefined();
    expect(line(lines, 'majoran')).toMatchObject({ quantity: '', staple: true });
    expect(line(lines, 'olivenöl')).toMatchObject({ quantity: '45 ml', staple: true });
  });

  it('rounds pieces up and keeps unknown ingredients', () => {
    const lines = list(recipe(1, 2, [{ name: 'Zwiebel', amount: 1.5, unit: 'pc' }, { name: 'Zwiebel', amount: 1, unit: 'pc' }, { name: 'Drachenfrucht', amount: 2 }, { name: 'Petersilie', amount: 2, unit: 'tbsp' }]));
    expect(line(lines, 'zwiebel')).toMatchObject({ name: 'Zwiebeln', quantity: '3' });
    expect(line(lines, 'drachenfrucht')).toMatchObject({ quantity: '2', aisle: 'other' });
    expect(line(lines, 'petersilie')!.quantity).toBe('1 Bund');
  });
});

describe('aisleOf', () => {
  it('sorts typed-in items into the shop', () => {
    expect(aisleOf('Milch')).toBe('dairy');
    expect(aisleOf('Spülmittel')).toBe('other');
  });
});

describe('shoppingText', () => {
  it('lists quantity and name', () => {
    expect(shoppingText('Einkauf', [{ name: 'Milch', quantity: '1 l' }, { name: 'Salz', quantity: '' }])).toBe('Einkauf\n\n- 1 l Milch\n- Salz');
  });
});
