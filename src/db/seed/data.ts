import { parseRecipe, type RecipeData } from '../../import/parse';
import de from './de.json';

export interface SeedBook {
  key: string;
  title: string;
  description: string;
  color: string;
  /** Seed version that added this book; books of the first seeds have none (= 2). */
  since: number;
  recipes: RecipeData[];
}

/** Seed recipes are stored in the AI import format and go through the same parser, which keeps both in sync. */
function load(raw: typeof de): SeedBook[] {
  return raw.cookbooks.map((book) => {
    const errors: string[] = [];
    const warnings: string[] = [];
    const recipes = book.recipes.map((r, i) => parseRecipe(r, `${book.key} #${i + 1}`, errors, warnings));
    if (errors.length || warnings.length) throw new Error(`Seed data invalid: ${[...errors, ...warnings].join(' ')}`);
    return { ...book, since: 'since' in book ? Number(book.since) : 2, recipes: recipes.map((r) => ({ ...r!, language: 'de' as const })) };
  });
}

export const SEED_BOOKS: SeedBook[] = load(de);
export const SEED_RECIPES: RecipeData[] = SEED_BOOKS.flatMap((b) => b.recipes);
