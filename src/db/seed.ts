import { db, type Recipe } from './db';

/**
 * 1: "Starter" cookbook with three recipes.
 * 2: six themed cookbooks; the three starter recipes move into them and get trainer data.
 * 3: nutrition per serving and the preset tags (onepot, high protein ...).
 * 4: "Wie bei Oma" cookbook (Austrian home cooking). Only books newer than the installed version are added.
 */
export const SEED_VERSION = 4;
/** Tags first shipped with version 3; only these are added to existing recipes, so removed tags stay removed. */
const V3_TAGS = ['onepot', 'meal prep', 'glutenfrei', 'laktosefrei', 'high protein', 'low calorie'];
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
      // From version 3 on only books newer than the installed seed are added, so cookbooks
      // and recipes the user deleted on purpose do not come back.
      if (version >= 3 && book.since <= version) continue;
      const existing = version === 0 ? undefined : await db.cookbooks.where('title').equals(book.title).first();
      const cookbookId =
        existing?.id ?? (await db.cookbooks.add({ title: book.title, description: book.description, color: book.color, createdAt: now + order++ }));

      for (const recipe of book.recipes) {
        const same = version === 0 ? [] : await db.recipes.filter((r) => r.title === recipe.title).toArray();
        const fromStarter = legacy && same.find((r) => r.cookbookIds.includes(legacy.id));
        if (fromStarter) {
          // Keep the user's id (plans point to it) and edits; only move it and add what is new.
          const unchanged = fromStarter.steps.length === recipe.steps.length && fromStarter.steps.every((s, i) => s.text === recipe.steps[i]!.text);
          await db.recipes.update(fromStarter.id!, {
            cookbookIds: [...fromStarter.cookbookIds.filter((b) => b !== legacy.id), cookbookId],
            trainer: fromStarter.trainer ?? recipe.trainer,
            ...(unchanged ? { steps: recipe.steps.map((s, i) => ({ ...s, ...fromStarter.steps[i] })) } : {}),
          });
        } else if (same.length === 0) {
          await db.recipes.add({ ...recipe, cookbookIds: [cookbookId], createdAt: now + order++ } as Recipe);
        }
        if (version > 0 && version < 3) {
          // Existing copies: add nutrition if they have none, and the new tags; the user's edits stay.
          for (const r of same) {
            await db.recipes.update(r.id, {
              tags: [...new Set([...r.tags, ...recipe.tags.filter((t) => V3_TAGS.includes(t))])],
              ...(!r.nutrition && recipe.nutrition ? { nutrition: recipe.nutrition } : {}),
            });
          }
        }
      }
    }

    if (legacy && (await db.recipes.where('cookbookIds').equals(legacy.id!).count()) === 0) await db.cookbooks.delete(legacy.id!);
    await db.meta.put({ key: 'seedVersion', value: SEED_VERSION });
  });
}
