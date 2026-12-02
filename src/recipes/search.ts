import { CATEGORY_LABEL, type Category, type Recipe } from '../db/db';

const norm = (s: string) => s.toLocaleLowerCase('de-DE').normalize('NFKD').replace(/[̀-ͯ]/g, '');

/** Every search word must match title, tags, description or an ingredient name; the recipe needs every given tag. */
export function filterRecipes(recipes: Recipe[], query: string, category?: Category, tags: readonly string[] = []): Recipe[] {
  const words = norm(query).split(/\s+/).filter(Boolean);
  return recipes.filter((r) => {
    if (category && r.category !== category) return false;
    if (!tags.every((t) => r.tags.includes(t))) return false;
    if (!words.length) return true;
    const hay = norm([r.title, r.description ?? '', CATEGORY_LABEL[r.category] ?? '', ...r.tags, ...r.ingredients.map((i) => i.name)].join(' '));
    return words.every((w) => hay.includes(w));
  });
}
