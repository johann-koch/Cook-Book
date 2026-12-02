import type { RecipeData } from '../import/parse';
import { db } from './db';
import { lang } from '../i18n/i18n';

const COVER_COLORS = ['#c8553d', '#e9b44c', '#5fa36a', '#6c9ab8', '#c97b9b', '#b8865b', '#4f9fa3', '#9b7bc9'];

export async function createCookbook(title: string): Promise<number> {
  const count = await db.cookbooks.count();
  return db.cookbooks.add({ title: title.trim(), color: COVER_COLORS[count % COVER_COLORS.length]!, createdAt: Date.now() });
}

export async function addRecipes(recipes: RecipeData[], cookbookId?: number): Promise<number[]> {
  const now = Date.now();
  return db.recipes.bulkAdd(
    recipes.map((r, i) => ({ language: lang, ...r, cookbookId, createdAt: now + i })),
    { allKeys: true },
  ) as Promise<number[]>;
}

/** Removes the recipe and every place it is used in week plans. */
export async function deleteRecipe(id: number): Promise<void> {
  await db.transaction('rw', db.recipes, db.planEntries, async () => {
    await db.planEntries.where('recipeId').equals(id).delete();
    await db.recipes.delete(id);
  });
}
