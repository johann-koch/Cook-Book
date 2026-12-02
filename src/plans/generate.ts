import { MEALS, totalMinutes, type Category, type Difficulty, type Meal, type PlanEntry, type Recipe, type WeekPlan } from '../db/db';

export interface GenerateOptions {
  /** Courses per meal, e.g. abend: ['Suppe', 'Hauptgericht', 'Salat']. */
  courses: Record<Meal, Category[]>;
  /** Total time limit in minutes; 0 = no limit. */
  maxMinutes: number;
  maxDifficulty: Difficulty;
  /** 'empty' fills only meals without recipes, 'all' replaces the whole plan. */
  mode: 'empty' | 'all';
}

export const DEFAULT_OPTIONS: GenerateOptions = {
  courses: { fruehstueck: ['Frühstück'], mittag: ['Hauptgericht'], abend: ['Hauptgericht'] },
  maxMinutes: 0,
  maxDifficulty: 3,
  mode: 'empty',
};

export type NewEntry = Omit<PlanEntry, 'id'>;

export interface GenerateResult {
  entries: NewEntry[];
  /** True when existing entries must be removed first. */
  replace: boolean;
  /** Categories without any matching recipe. */
  missing: Category[];
}

/**
 * Picks recipes per day, meal and course. Avoids repeats within the plan;
 * only when a category runs out it starts reusing the least used ones.
 */
export function generatePlan(
  plan: Pick<WeekPlan, 'id' | 'days' | 'meals' | 'servings'>,
  recipes: Recipe[],
  existing: Pick<PlanEntry, 'day' | 'meal' | 'recipeId'>[],
  options: GenerateOptions,
  random: () => number = Math.random,
): GenerateResult {
  const fits = (r: Recipe) => r.difficulty <= options.maxDifficulty && (!options.maxMinutes || totalMinutes(r) <= options.maxMinutes);
  const pool = recipes.filter(fits);
  const kept = options.mode === 'all' ? [] : existing;

  const uses = new Map<number, number>();
  for (const e of kept) uses.set(e.recipeId, (uses.get(e.recipeId) ?? 0) + 1);
  const filled = new Set(kept.map((e) => `${e.day}|${e.meal}`));

  const entries: NewEntry[] = [];
  const missing = new Set<Category>();
  for (let day = 0; day < plan.days; day++) {
    for (const meal of MEALS) {
      if (!plan.meals.includes(meal) || filled.has(`${day}|${meal}`)) continue;
      const usedHere = new Set<number>();
      options.courses[meal].forEach((category, order) => {
        const candidates = pool.filter((r) => r.category === category && !usedHere.has(r.id));
        if (!candidates.length) {
          missing.add(category);
          return;
        }
        const fewest = Math.min(...candidates.map((r) => uses.get(r.id) ?? 0));
        const least = candidates.filter((r) => (uses.get(r.id) ?? 0) === fewest);
        const pick = least[Math.floor(random() * least.length)]!;
        uses.set(pick.id, fewest + 1);
        usedHere.add(pick.id);
        entries.push({ planId: plan.id, day, meal, recipeId: pick.id, servings: plan.servings, order });
      });
    }
  }
  return { entries, replace: options.mode === 'all', missing: [...missing] };
}
