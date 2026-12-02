import { db, type Recipe } from './db';

/**
 * 1: "Starter" cookbook with three recipes.
 * 2: six themed cookbooks; the three starter recipes move into them and get trainer data.
 */
export const SEED_VERSION = 2;
const LEGACY_BOOK = 'Starter';

async function installedVersion(): Promise<number> {
  const stored = (await db.meta.get('seedVersion'))?.value;
  if (typeof stored === 'number') return stored;
  // Before versioning: an empty database was never seeded, anything else had the starter book.
  return (await db.cookbooks.count()) + (await db.recipes.count()) === 0 ? 0 : 1;
}

/** Adds the bundled cookbooks once, and the newer ones to databases seeded by an older version. Safe to call on every start. */
export async function seedIfEmpty(): Promise<void> {
  if ((await installedVersion()) >= SEED_VERSION) return;
  const { SEED_BOOKS } = await import('./seed/data');

  await db.transaction('rw', db.cookbooks, db.recipes, db.meta, async () => {
    const version = await installedVersion();
    if (version >= SEED_VERSION) return;
    const now = Date.now();
    let order = 0;
    const legacy = version === 1 ? await db.cookbooks.where('title').equals(LEGACY_BOOK).first() : undefined;

    for (const book of SEED_BOOKS) {
      const existing = version === 0 ? undefined : await db.cookbooks.where('title').equals(book.title).first();
      const cookbookId =
        existing?.id ?? (await db.cookbooks.add({ title: book.title, description: book.description, color: book.color, createdAt: now + order++ }));

      for (const recipe of book.recipes) {
        const same = version === 0 ? [] : await db.recipes.filter((r) => r.title === recipe.title).toArray();
        const fromStarter = legacy && same.find((r) => r.cookbookId === legacy.id);
        if (fromStarter) {
          // Keep the user's id (plans point to it) and edits; only move it and add what is new.
          const unchanged = fromStarter.steps.length === recipe.steps.length && fromStarter.steps.every((s, i) => s.text === recipe.steps[i]!.text);
          await db.recipes.update(fromStarter.id!, {
            cookbookId,
            trainer: fromStarter.trainer ?? recipe.trainer,
            ...(unchanged ? { steps: recipe.steps.map((s, i) => ({ ...s, ...fromStarter.steps[i] })) } : {}),
          });
        } else if (same.length === 0) {
          await db.recipes.add({ ...recipe, cookbookId, createdAt: now + order++ } as Recipe);
        }
      }
    }

    if (legacy && (await db.recipes.where('cookbookId').equals(legacy.id!).count()) === 0) await db.cookbooks.delete(legacy.id!);
    await db.meta.put({ key: 'seedVersion', value: SEED_VERSION });
  });
}
