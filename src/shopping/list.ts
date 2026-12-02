import type { PlanEntry, Recipe, WeekPlan } from '../db/db';
import { formatQuantity } from '../recipes/format';

export interface ShoppingLine {
  /** Normalized ingredient name; stable across plan changes, used to remember the tick. */
  key: string;
  name: string;
  /** "450 g", "2 Stk + 1 Zehe", or "" when no recipe states an amount. */
  quantity: string;
  recipes: string[];
  /** Salt, pepper, oil, water: usually at home, listed separately to check. */
  staple: boolean;
}

/** Units that can be added up after converting to a base unit. */
const BASE: Record<string, [base: string, factor: number]> = {
  mg: ['g', 0.001],
  g: ['g', 1],
  kg: ['g', 1000],
  ml: ['ml', 1],
  cl: ['ml', 10],
  dl: ['ml', 100],
  l: ['ml', 1000],
};

/** Singular and plural written differently in recipes. */
const ALIASES: Record<string, string> = {
  ei: 'eier',
  zwiebeln: 'zwiebel',
  karotte: 'karotten',
  knoblauchzehe: 'knoblauch',
  knoblauchzehen: 'knoblauch',
  limetten: 'limette',
  zitronen: 'zitrone',
  tomate: 'tomaten',
  kartoffel: 'kartoffeln',
};

/** "Pecorino Romano, fein gerieben" and "Haferflocken (zart)" become "pecorino romano" and "haferflocken". */
export function ingredientKey(name: string): string {
  const key = name
    .replace(/\([^)]*\)/g, ' ')
    .split(',')[0]!
    .toLocaleLowerCase('de-DE')
    .replace(/\s+/g, ' ')
    .trim();
  return ALIASES[key] ?? key;
}

const displayName = (name: string) => name.replace(/\([^)]*\)/g, ' ').split(',')[0]!.replace(/\s+/g, ' ').trim();

const STAPLE = /^(salz|pfeffer|.*\bpfeffer\b.*|salz und pfeffer|zucker|wasser|eiswasser|.*öl|öl)$/;
export const isStaple = (key: string) => STAPLE.test(key) && !/pfefferschote|paprika/.test(key);

/** Sums amounts per unit; mass and volume are converted and shown in the larger unit from 1000 on. */
function quantityText(amounts: Map<string, number>): string {
  const parts: string[] = [];
  for (const [unit, amount] of amounts) {
    if (unit === 'g' && amount >= 1000) parts.push(formatQuantity({ amount: amount / 1000, unit: 'kg' }));
    else if (unit === 'ml' && amount >= 1000) parts.push(formatQuantity({ amount: amount / 1000, unit: 'l' }));
    else if (amount > 0) parts.push(formatQuantity({ amount, unit: unit || undefined }));
  }
  return parts.join(' + ');
}

/** Builds the shopping list for the visible days and meals of a plan, scaled to each entry's servings. */
export function buildShoppingList(
  plan: Pick<WeekPlan, 'days' | 'meals'>,
  entries: PlanEntry[],
  recipes: Map<number, Recipe>,
): ShoppingLine[] {
  const lines = new Map<string, { name: string; amounts: Map<string, number>; recipes: Set<string> }>();
  for (const entry of entries) {
    if (!plan.days.includes(entry.day) || !plan.meals.includes(entry.meal)) continue;
    const recipe = recipes.get(entry.recipeId);
    if (!recipe) continue;
    const factor = entry.servings / recipe.servings;
    for (const ing of recipe.ingredients) {
      const key = ingredientKey(ing.name);
      if (!key) continue;
      const line = lines.get(key) ?? { name: displayName(ing.name), amounts: new Map(), recipes: new Set() };
      line.recipes.add(recipe.title);
      if (ing.amount !== undefined) {
        const [unit, toBase] = BASE[ing.unit ?? ''] ?? [ing.unit ?? '', 1];
        line.amounts.set(unit, (line.amounts.get(unit) ?? 0) + ing.amount * toBase * factor);
      }
      lines.set(key, line);
    }
  }
  return [...lines]
    .map(([key, l]) => ({ key, name: l.name, quantity: quantityText(l.amounts), recipes: [...l.recipes].sort(), staple: isStaple(key) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'de'));
}

/** Plain text for messengers and notes apps; ticked items are left out. */
export function shoppingText(title: string, lines: { name: string; quantity: string }[]): string {
  return [title, '', ...lines.map((l) => `- ${[l.quantity, l.name].filter(Boolean).join(' ')}`)].join('\n');
}
