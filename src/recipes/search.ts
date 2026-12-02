import { CATEGORY_LABEL, type Category, type Recipe } from '../db/db';
import { AISLE_ORDER, GROUPS, findProduct, ingredientTerms, type Aisle } from '../ingredients/ingredients';

const norm = (s: string) => s.toLocaleLowerCase('de-DE').normalize('NFKD').replace(/[̀-ͯ]/g, '');

/**
 * Every search word must match title, tags, description or an ingredient name; the recipe needs every given tag
 * and every given ingredient (a product, a group like "Nudeln", or the name of an ingredient outside the catalog).
 */
export function filterRecipes(recipes: Recipe[], query: string, category?: Category, tags: readonly string[] = [], ingredients: readonly string[] = []): Recipe[] {
  const words = norm(query).split(/\s+/).filter(Boolean);
  return recipes.filter((r) => {
    if (category && r.category !== category) return false;
    if (!tags.every((t) => r.tags.includes(t))) return false;
    if (ingredients.length) {
      const terms = ingredientTerms(r.ingredients);
      if (!ingredients.every((i) => terms.has(i))) return false;
    }
    if (!words.length) return true;
    const hay = norm([r.title, r.description ?? '', CATEGORY_LABEL[r.category] ?? '', ...r.tags, ...r.ingredients.map((i) => i.name)].join(' '));
    return words.every((w) => hay.includes(w));
  });
}

export interface IngredientOption {
  term: string;
  /** Recipes that use it. */
  count: number;
}

/** What the ingredient search offers: groups first, then every ingredient in use, by aisle. */
export function ingredientOptions(recipes: Recipe[]): { groups: IngredientOption[]; aisles: [Aisle, IngredientOption[]][] } {
  const counts = new Map<string, number>();
  for (const r of recipes) for (const t of ingredientTerms(r.ingredients)) counts.set(t, (counts.get(t) ?? 0) + 1);
  const option = (term: string) => ({ term, count: counts.get(term) ?? 0 });
  const byName = (a: IngredientOption, b: IngredientOption) => a.term.localeCompare(b.term, 'de');
  const groups = GROUPS.filter((g) => counts.has(g)).map(option).sort(byName);
  const aisles = new Map<Aisle, IngredientOption[]>();
  for (const term of counts.keys()) {
    if (GROUPS.includes(term) && !findProduct(term)) continue;
    const aisle = findProduct(term)?.aisle ?? 'other';
    aisles.set(aisle, [...(aisles.get(aisle) ?? []), option(term)]);
  }
  return { groups, aisles: AISLE_ORDER.filter((a) => aisles.has(a)).map((a) => [a, aisles.get(a)!.sort(byName)]) };
}
