import { STANDARD_COLORS } from '../ui/colors';
import type { RecipeData } from '../import/parse';
import { db, type Cookbook } from './db';
import { lang } from '../i18n/i18n';
import { rememberTags } from '../tags/tags';

export const COVER_COLORS = STANDARD_COLORS.map((c) => c.hex);

export async function createCookbook(title: string): Promise<number> {
  const count = await db.cookbooks.count();
  return db.cookbooks.add({ title: title.trim(), color: COVER_COLORS[count % COVER_COLORS.length]!, createdAt: Date.now() });
}

export async function addRecipes(recipes: RecipeData[], cookbookId?: number): Promise<number[]> {
  const cookbookIds = cookbookId !== undefined ? [cookbookId] : [];
  const now = Date.now();
  await rememberTags(recipes.flatMap((r) => r.tags));
  return db.recipes.bulkAdd(
    recipes.map((r, i) => ({ language: lang, ...r, cookbookIds, createdAt: now + i })),
    { allKeys: true },
  ) as Promise<number[]>;
}

/** Puts a recipe into a cookbook or takes it out; the recipe itself stays. */
export async function setInCookbook(recipeId: number, cookbookId: number, inside: boolean): Promise<void> {
  await db.recipes
    .where('id')
    .equals(recipeId)
    .modify((r) => {
      const others = r.cookbookIds.filter((id) => id !== cookbookId);
      r.cookbookIds = inside ? [...others, cookbookId] : others;
    });
}

/** Number of recipes per cookbook, for covers. */
export async function cookbookCounts(): Promise<Map<number, number>> {
  const map = new Map<number, number>();
  await db.recipes.each((r) => r.cookbookIds.forEach((id) => map.set(id, (map.get(id) ?? 0) + 1)));
  return map;
}

export async function setFavorite(id: number, favorite: boolean): Promise<void> {
  await db.recipes.update(id, { favorite: favorite || undefined });
}

export async function setPinned(id: number, pinned: boolean): Promise<void> {
  await db.cookbooks.update(id, { pinned: pinned || undefined });
}

/** Removes the recipe and every place it is used in week plans. */
export async function deleteRecipe(id: number): Promise<void> {
  await db.transaction('rw', db.recipes, db.planEntries, db.photos, async () => {
    await db.planEntries.where('recipeId').equals(id).delete();
    await db.photos.delete(id);
    await db.recipes.delete(id);
  });
}

export async function updateCookbook(id: number, patch: Partial<Omit<Cookbook, 'id' | 'createdAt'>>): Promise<void> {
  await db.cookbooks.update(id, patch);
}

/**
 * Deletes a cookbook; its recipes stay under Rezepte. With recipes: those only in this cookbook go too,
 * including their places in week plans; recipes also in other cookbooks only leave this one.
 */
export async function deleteCookbook(id: number, withRecipes: boolean): Promise<void> {
  await db.transaction('rw', [db.cookbooks, db.recipes, db.planEntries, db.sessions, db.photos], async () => {
    const recipes = await db.recipes.where('cookbookIds').equals(id).toArray();
    const only = withRecipes ? recipes.filter((r) => r.cookbookIds.length === 1).map((r) => r.id) : [];
    if (only.length) {
      await db.planEntries.where('recipeId').anyOf(only).delete();
      await db.sessions.where('recipeId').anyOf(only).delete();
      await db.recipes.bulkDelete(only);
      await db.photos.bulkDelete(only);
    }
    await db.recipes.where('cookbookIds').equals(id).modify((r) => {
      r.cookbookIds = r.cookbookIds.filter((b) => b !== id);
    });
    await db.cookbooks.delete(id);
  });
}

/** Recipes that would be deleted with the cookbook (in no other cookbook). */
export async function onlyInCookbook(id: number): Promise<number> {
  return (await db.recipes.where('cookbookIds').equals(id).toArray()).filter((r) => r.cookbookIds.length === 1).length;
}
