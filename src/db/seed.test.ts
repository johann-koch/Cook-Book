import { describe, expect, it } from 'vitest';
import { db, type Recipe } from './db';
import { SEED_VERSION, seedIfEmpty } from './seed';
import { SEED_BOOKS, SEED_RECIPES } from './seed/data';

describe('seed data', () => {
  it('covers every category and has trainer data everywhere', () => {
    expect(new Set(SEED_RECIPES.map((r) => r.category)).size).toBe(10);
    expect(SEED_RECIPES.length).toBeGreaterThanOrEqual(20);
    expect(SEED_RECIPES.filter((r) => !r.trainer?.targetMinutes)).toEqual([]);
    expect(new Set(SEED_RECIPES.map((r) => r.title)).size).toBe(SEED_RECIPES.length);
  });
});

describe('seedIfEmpty', () => {
  it('fills an empty database once', async () => {
    await seedIfEmpty();
    await seedIfEmpty();
    expect(await db.cookbooks.count()).toBe(SEED_BOOKS.length);
    expect(await db.recipes.count()).toBe(SEED_RECIPES.length);
    expect((await db.meta.get('seedVersion'))?.value).toBe(SEED_VERSION);
  });

  it('does not refill a database the user emptied', async () => {
    await seedIfEmpty();
    await db.recipes.clear();
    await db.cookbooks.clear();
    await seedIfEmpty();
    expect(await db.recipes.count()).toBe(0);
  });

  it('upgrades a version 1 database: moves the starter recipes, keeps ids and edits, removes the empty starter book', async () => {
    const starter = await db.cookbooks.add({ title: 'Starter', color: '#000', createdAt: 0 });
    const own = await db.cookbooks.add({ title: 'Meins', color: '#000', createdAt: 1 });
    const carbonara = SEED_RECIPES.find((r) => r.title === 'Spaghetti Carbonara')!;
    const { trainer: _t, ...plain } = carbonara;
    const carbonaraId = await db.recipes.add({ ...plain, steps: plain.steps.map((s) => ({ text: s.text, tip: 'Mein Tipp' })), cookbookId: starter, createdAt: 0 } as Recipe);
    const soup = SEED_RECIPES.find((r) => r.title === 'Kürbissuppe mit Ingwer')!;
    const soupId = await db.recipes.add({ ...soup, trainer: undefined, steps: [{ text: 'Eigener Ablauf' }], cookbookId: starter, createdAt: 0 } as Recipe);
    await db.recipes.add({ ...SEED_RECIPES.find((r) => r.title === 'Hummus')!, cookbookId: own, createdAt: 0 } as Recipe);

    await seedIfEmpty();

    const italian = await db.cookbooks.where('title').equals('Italienisch').first();
    const moved = (await db.recipes.get(carbonaraId))!;
    expect(moved.cookbookId).toBe(italian!.id);
    expect(moved.trainer).toEqual(carbonara.trainer);
    expect(moved.steps[5]).toMatchObject({ tip: 'Mein Tipp', technique: carbonara.steps[5]!.technique });
    expect((await db.recipes.get(soupId))!.steps).toEqual([{ text: 'Eigener Ablauf' }]);
    expect(await db.recipes.where('title').equals('Hummus').count()).toBe(1);
    expect(await db.cookbooks.where('title').equals('Starter').count()).toBe(0);
    expect(await db.recipes.count()).toBe(SEED_RECIPES.length);
  });
});
