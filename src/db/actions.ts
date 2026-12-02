import type { RecipeData } from '../import/parse';
import { db, type Cookbook } from './db';
import { lang } from '../i18n/i18n';
import { rememberTags } from '../tags/tags';

export const COVER_COLORS = ['#c8553d', '#e9b44c', '#5fa36a', '#6c9ab8', '#c97b9b', '#b8865b', '#4f9fa3', '#9b7bc9'];

export async function createCookbook(title: string): Promise<number> {
  const count = await db.cookbooks.count();
  return db.cookbooks.add({ title: title.trim(), color: COVER_COLORS[count % COVER_COLORS.length]!, createdAt: Date.now() });
}

export async function addRecipes(recipes: RecipeData[], cookbookId?: number): Promise<number[]> {
  const now = Date.now();
  await rememberTags(recipes.flatMap((r) => r.tags));
  return db.recipes.bulkAdd(
    recipes.map((r, i) => ({ language: lang, ...r, cookbookId, createdAt: now + i })),
    { allKeys: true },
  ) as Promise<number[]>;
}

export async function setFavorite(id: number, favorite: boolean): Promise<void> {
  await db.recipes.update(id, { favorite: favorite || undefined });
}

export async function setPinned(id: number, pinned: boolean): Promise<void> {
  await db.cookbooks.update(id, { pinned: pinned || undefined });
}

/** Removes the recipe and every place it is used in week plans. */
export async function deleteRecipe(id: number): Promise<void> {
  await db.transaction('rw', db.recipes, db.planEntries, async () => {
    await db.planEntries.where('recipeId').equals(id).delete();
    await db.recipes.delete(id);
  });
}

export async function updateCookbook(id: number, patch: Partial<Omit<Cookbook, 'id' | 'createdAt'>>): Promise<void> {
  await db.cookbooks.update(id, patch);
}

/** Deletes a cookbook. Its recipes either stay (without cookbook) or go too, including their places in week plans. */
export async function deleteCookbook(id: number, withRecipes: boolean): Promise<void> {
  await db.transaction('rw', db.cookbooks, db.recipes, db.planEntries, db.sessions, async () => {
    const ids = (await db.recipes.where('cookbookId').equals(id).primaryKeys()) as number[];
    if (withRecipes) {
      await db.planEntries.where('recipeId').anyOf(ids).delete();
      await db.sessions.where('recipeId').anyOf(ids).delete();
      await db.recipes.bulkDelete(ids);
    } else {
      await db.recipes.where('cookbookId').equals(id).modify((r) => void delete r.cookbookId);
    }
    await db.cookbooks.delete(id);
  });
}
