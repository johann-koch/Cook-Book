import { describe, expect, it } from 'vitest';
import type { PlanEntry, Recipe } from '../db/db';
import { buildShoppingList, ingredientKey, isStaple, shoppingText } from './list';

const recipe = (id: number, servings: number, ingredients: Recipe['ingredients']): Recipe =>
  ({ id, title: `R${id}`, servings, ingredients, steps: [], category: 'main', prepMinutes: 0, cookMinutes: 0, difficulty: 1, tags: [], cookbookIds: [], createdAt: 0 }) as Recipe;
const entry = (recipeId: number, servings: number, day = 0, meal: PlanEntry['meal'] = 'abend'): PlanEntry => ({ id: 0, planId: 1, day, meal, recipeId, servings, order: 0 });
const plan = { days: [0, 1, 2, 3, 4, 5, 6], meals: ['fruehstueck', 'mittag', 'abend'] as PlanEntry['meal'][] };

describe('ingredientKey', () => {
  it('ignores notes, brackets, case and simple plural forms', () => {
    expect(ingredientKey('Pecorino Romano, fein gerieben')).toBe('pecorino romano');
    expect(ingredientKey('Haferflocken (zart)')).toBe('haferflocken');
    expect(ingredientKey('Ei')).toBe(ingredientKey('Eier'));
  });
});

describe('isStaple', () => {
  it('marks salt, pepper, oil and water, not peppers', () => {
    expect(['salz', 'schwarzer pfeffer', 'olivenöl', 'wasser', 'salz und pfeffer'].every(isStaple)).toBe(true);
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
    const list = buildShoppingList(plan, [entry(1, 4), entry(2, 2), entry(3, 2)], recipes);
    const by = (k: string) => list.find((l) => l.key === k)!;
    // 400 g + 500 g
    expect(by('spaghetti').quantity).toBe('900 g');
    // 4 + 0.5 eggs
    expect(by('eier').quantity).toBe('4 ½ Stk');
    // 250 ml + 600 ml
    expect(by('milch').quantity).toBe('850 ml');
    expect(by('knoblauch').quantity).toBe('2 Zehe + 1 Stk');
    expect(by('salz')).toMatchObject({ quantity: '', staple: true, recipes: ['R1'] });
    expect(by('spaghetti').recipes).toEqual(['R1', 'R2']);
  });

  it('shows kg and l from 1000 on', () => {
    const list = buildShoppingList(plan, [entry(2, 8), entry(3, 2)], recipes);
    expect(list.find((l) => l.key === 'spaghetti')!.quantity).toBe('2 kg');
    expect(list.find((l) => l.key === 'milch')!.quantity).toBe('1,6 l');
  });

  it('skips hidden days and meals and sorts by name', () => {
    const list = buildShoppingList({ days: [0], meals: ['abend'] }, [entry(1, 2), entry(2, 4, 3), entry(3, 2, 0, 'mittag')], recipes);
    expect(list.map((l) => l.name)).toEqual(['Eier', 'Salz', 'Spaghetti']);
  });
});

describe('shoppingText', () => {
  it('lists quantity and name', () => {
    expect(shoppingText('Einkauf', [{ name: 'Milch', quantity: '1 l' }, { name: 'Salz', quantity: '' }])).toBe('Einkauf\n\n- 1 l Milch\n- Salz');
  });
});
