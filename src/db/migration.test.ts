import { describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import { db } from './db';

describe('database upgrade v1 -> v2', () => {
  it('maps German categories and units to language-neutral ids', async () => {
    db.close();
    await Dexie.delete('cookbook-db');
    const old = new Dexie('cookbook-db');
    old.version(1).stores({ cookbooks: '++id, title, createdAt', recipes: '++id, cookbookId, category, title, *tags, createdAt', plans: '++id, name, createdAt', planEntries: '++id, planId, recipeId, [planId+day+meal]', shopping: '++id, planId, [planId+key]' });
    await old.table('recipes').add({
      title: 'Alt',
      category: 'Hauptgericht',
      tags: [],
      ingredients: [{ name: 'Öl', amount: 2, unit: 'EL' }, { name: 'Salz', unit: '' }, { name: 'Wein', amount: 1, unit: 'Glas' }],
      steps: [{ text: 'x' }],
      createdAt: 1,
    });
    old.close();

    await db.open();
    const r = (await db.recipes.toArray())[0]!;
    expect(r.category).toBe('main');
    expect(r.ingredients.map((i) => i.unit)).toEqual(['tbsp', undefined, 'Glas']);
  });
});
