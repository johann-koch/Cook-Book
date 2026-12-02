import { describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import { db } from './db';

describe('database upgrade from v1', () => {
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
    await old.table('plans').add({ name: 'Alt', days: 3, meals: ['abend'], servings: 2, createdAt: 1 });
    old.close();

    await db.open();
    const r = (await db.recipes.toArray())[0]!;
    expect(r.category).toBe('main');
    expect(r.ingredients.map((i) => i.unit)).toEqual(['tbsp', undefined, 'Glas']);
    expect((await db.plans.toArray())[0]!.days).toEqual([0, 1, 2]);
  });
});

describe('database upgrade to v6', () => {
  it('writes every ingredient as one product in the catalog spelling', async () => {
    db.close();
    await Dexie.delete('cookbook-db');
    const old = new Dexie('cookbook-db');
    old.version(5).stores({
      cookbooks: '++id, title, createdAt',
      recipes: '++id, *cookbookIds, category, title, *tags, createdAt',
      plans: '++id, name, createdAt',
      planEntries: '++id, planId, recipeId, [planId+day+meal]',
      shopping: '++id, planId, [planId+key]',
      photos: 'recipeId',
    });
    await old.table('recipes').add({
      title: 'Alt',
      category: 'main',
      tags: [],
      cookbookIds: [],
      ingredients: [{ name: 'Eier, zimmerwarm', amount: 2, unit: 'pc' }, { name: 'Milch/Schlagsahne', amount: 1, unit: 'tbsp' }, { name: 'Salz und Pfeffer' }, { name: 'Puderzucker', amount: 20, unit: 'g' }],
      steps: [{ text: 'x' }],
      createdAt: 1,
    });
    old.close();

    await db.open();
    const r = (await db.recipes.toArray())[0]!;
    expect(r.ingredients).toEqual([
      { name: 'Ei', amount: 2, unit: 'pc', note: 'zimmerwarm' },
      { name: 'Milch', amount: 1, unit: 'tbsp', note: 'oder Schlagsahne' },
      { name: 'Salz' },
      { name: 'Pfeffer' },
      { name: 'Staubzucker', amount: 20, unit: 'g' },
    ]);
  });
});
