import { describe, expect, it } from 'vitest';
import { db } from '../db/db';
import { seedIfEmpty } from '../db/seed';
import { addEntry, createPlan } from '../plans/actions';
import { setChecked, addManualItem } from '../shopping/actions';
import { packageFileName, packageToHtml } from './html';
import { PackageError, exportBackup, exportCookbook, exportPlan, exportRecipe, importPackage, previewImport, readPackage } from './package';

/** Simulates the friend's phone: an empty app (bundled cookbooks already deleted). */
async function emptyDevice() {
  await Promise.all([db.cookbooks.clear(), db.recipes.clear(), db.plans.clear(), db.planEntries.clear(), db.shopping.clear(), db.sessions.clear()]);
}
const roundTrip = async (pkg: Parameters<typeof packageToHtml>[0]) => readPackage(packageToHtml(pkg));
const byTitle = async (t: string) => (await db.recipes.where('title').equals(t).first())!;

describe('share package', () => {
  it('sends a cookbook with all recipes, coach data included, and merges by title on import', async () => {
    await seedIfEmpty();
    const italian = (await db.cookbooks.where('title').equals('Italienisch').first())!;
    const carbonara = await byTitle('Spaghetti Carbonara');
    const pkg = await roundTrip(await exportCookbook(italian.id));
    expect(pkg.kind).toBe('cookbook');
    expect(pkg.recipes).toHaveLength(6);

    await emptyDevice();
    const preview = await previewImport(pkg);
    expect(preview).toMatchObject({ newRecipes: 6, knownRecipes: 0, cookbooks: [{ title: 'Italienisch', exists: false }] });
    await importPackage(pkg);
    const imported = await byTitle('Spaghetti Carbonara');
    const { id: _a, cookbookIds: _b, createdAt: _c, ...expected } = carbonara;
    expect(imported).toMatchObject(expected);
    expect((await db.cookbooks.get(imported.cookbookIds[0]!))!.title).toBe('Italienisch');

    // Importing the same file again adds nothing.
    expect(await previewImport(pkg)).toMatchObject({ newRecipes: 0, knownRecipes: 6, cookbooks: [{ exists: true }] });
    const again = await importPackage(pkg);
    expect(again.added).toBe(0);
    expect(await db.recipes.count()).toBe(6);
    expect(await db.cookbooks.count()).toBe(1);
  });

  it('puts a single shared recipe into the chosen cookbook', async () => {
    await seedIfEmpty();
    const pkg = await roundTrip(await exportRecipe((await byTitle('Hummus')).id));
    await emptyDevice();
    const book = await db.cookbooks.add({ title: 'Von Freunden', color: '#000', createdAt: 0 } as never);
    const r = await importPackage(pkg, { targetCookbookId: book });
    expect((await db.recipes.get(r.recipeIds[0]!))!.cookbookIds).toEqual([book]);
  });

  it('sends a week plan with its recipes, and a shopping list with its ticks', async () => {
    await seedIfEmpty();
    const plan = await createPlan();
    await db.plans.update(plan, { days: [0, 4], name: 'WG-Woche' });
    await addEntry(plan, 0, 'abend', (await byTitle('Minestrone')).id, 4);
    await addEntry(plan, 4, 'mittag', (await byTitle('Hummus')).id, 2);
    await addEntry(plan, 2, 'mittag', (await byTitle('Tiramisu')).id, 2); // hidden day: not sent
    await setChecked(plan, 'karotten', false, true);
    await addManualItem(plan, 'Brot');

    const shopping = await roundTrip(await exportPlan(plan, 'shopping'));
    expect(shopping.recipes.map((r) => r.title).sort()).toEqual(['Hummus', 'Minestrone']);
    await emptyDevice();
    const { planIds } = await importPackage(shopping);
    const got = (await db.plans.get(planIds[0]!))!;
    expect(got).toMatchObject({ name: 'WG-Woche', days: [0, 4] });
    const entries = await db.planEntries.where('planId').equals(got.id).toArray();
    expect(entries.map((e) => [e.day, e.meal, e.servings])).toEqual([
      [0, 'abend', 4],
      [4, 'mittag', 2],
    ]);
    const items = await db.shopping.where('planId').equals(got.id).toArray();
    expect(items.map((i) => [i.key, i.checked, i.manual]).sort()).toEqual([
      ['Brot', false, true],
      ['karotten', true, false],
    ]);
  });

  it('restores a full backup, replacing everything, without the bundled cookbooks coming back', async () => {
    await seedIfEmpty();
    const plan = await createPlan();
    await addEntry(plan, 0, 'abend', (await byTitle('Minestrone')).id, 2);
    await db.sessions.add({ recipeId: (await byTitle('Minestrone')).id, startedAt: 1, totalSeconds: 600, stepSeconds: [600], note: 'Schneller schneiden' } as never);
    const backup = await roundTrip(await exportBackup());
    await db.recipes.where('title').equals('Hummus').delete();
    await db.recipes.add({ title: 'Wird ersetzt', steps: [{ text: 'x' }] } as never);

    await importPackage(backup, { replace: true });
    expect(await db.recipes.count()).toBe(backup.recipes.length);
    expect(await db.recipes.where('title').equals('Wird ersetzt').count()).toBe(0);
    expect(await db.cookbooks.count()).toBe(backup.cookbooks.length);
    const [session] = await db.sessions.toArray();
    expect(session).toMatchObject({ recipeId: (await byTitle('Minestrone')).id, note: 'Schneller schneiden' });
    await seedIfEmpty();
    expect(await db.recipes.count()).toBe(backup.recipes.length);
  });
});

describe('readPackage', () => {
  it('rejects files that are not from the app, with a clear message', () => {
    expect(() => readPackage('hallo')).toThrow(PackageError);
    expect(() => readPackage('{"app":"other"}')).toThrow('keine Kochbuch-Datei');
    expect(() => readPackage('{"app":"kochbuch","format":2}')).toThrow('neueren Version');
  });

  it('drops broken parts and keeps the rest', () => {
    const pkg = readPackage(
      JSON.stringify({
        app: 'kochbuch',
        format: 1,
        kind: 'plan',
        recipes: [{ ref: 1, title: 'Gut', steps: ['a'], servings: 2, category: 'main', difficulty: 1 }, { ref: 2, title: 'Ohne Schritte' }],
        plans: [{ ref: 1, name: 'P', days: [0, 9, 'x'], entries: [{ day: 0, meal: 'abend', recipeRef: 1 }, { day: 1, meal: 'abend', recipeRef: 2 }, { day: 1, meal: 'nachts', recipeRef: 1 }] }],
      }),
    );
    expect(pkg.recipes.map((r) => r.title)).toEqual(['Gut']);
    expect(pkg.plans[0]).toMatchObject({ days: [0], entries: [{ day: 0, meal: 'abend', recipeRef: 1 }] });
  });
});

describe('packageToHtml', () => {
  it('escapes text and keeps the embedded data intact', async () => {
    await seedIfEmpty();
    const id = await db.recipes.add({ ...(await byTitle('Hummus')), id: undefined, title: 'Böse </script><img src=x onerror=alert(1)>' } as never);
    const pkg = await exportRecipe(id);
    const html = packageToHtml(pkg);
    expect(html).not.toContain('<img src=x');
    expect(readPackage(html).recipes[0]!.title).toBe('Böse </script><img src=x onerror=alert(1)>');
    expect(packageFileName(pkg)).toBe('Rezept - Böse script img src=x onerror=alert(1).html');
  });
});

describe('compatibility', () => {
  it('still reads files shared by earlier versions of the app', async () => {
    const { default: html } = await import('../import/fixtures/share-recipe.html?raw');
    const pkg = readPackage(html);
    expect(pkg).toMatchObject({ kind: 'recipe', title: 'Hummus von Lena', exportedAt: '2026-12-02T12:00:00.000Z' });
    expect(pkg.recipes[0]!.trainer?.skills.length).toBeGreaterThan(0);
  });
});
