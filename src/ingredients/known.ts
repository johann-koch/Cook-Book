import { db } from '../db/db';
import { PRODUCTS, findProduct } from './ingredients';

/**
 * Ingredient names to reuse: every catalog product plus names in the user's recipes that the catalog does not know.
 * Used for the editor's suggestions and in the import prompt, so new recipes use the same names.
 */
export async function knownIngredientNames(): Promise<string[]> {
  const names = new Set(PRODUCTS.filter((p) => !p.skip).map((p) => p.name));
  await db.recipes.each((r) => {
    for (const i of r.ingredients) if (!findProduct(i.name)) names.add(i.name.trim());
  });
  return [...names].filter(Boolean).sort((a, b) => a.localeCompare(b, 'de'));
}
