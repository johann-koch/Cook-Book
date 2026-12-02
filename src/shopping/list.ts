import type { PlanEntry, Recipe, WeekPlan } from '../db/db';
import { formatQuantity } from '../recipes/format';
import { AISLE_ORDER, PRODUCTS, findProduct, ingredientName, toBuyUnit, type Aisle, type Product } from '../ingredients/ingredients';

export interface ShoppingLine {
  /** Product name in lower case; stable across plan changes, used to remember the tick. */
  key: string;
  name: string;
  /** "9", "750 g", "1 Bund" or "" when no recipe states an amount. */
  quantity: string;
  recipes: string[];
  /** Salt, pepper, oil, spices: usually at home, listed separately to check. */
  staple: boolean;
  aisle: Aisle;
}

const PRODUCT_BY_NAME = new Map(PRODUCTS.map((p) => [p.name, p]));

/** Units that can be added up after converting to a base unit (ingredients not in the catalog). */
const BASE: Record<string, [base: string, factor: number]> = {
  mg: ['g', 0.001],
  g: ['g', 1],
  kg: ['g', 1000],
  ml: ['ml', 1],
  cl: ['ml', 10],
  dl: ['ml', 100],
  l: ['ml', 1000],
};

const cleanName = (name: string) => name.replace(/\([^)]*\)/g, ' ').split(',')[0]!.replace(/\s+/g, ' ').trim();

/** Key for ingredients outside the catalog: "Pecorino Romano, fein gerieben" > "pecorino romano". */
export function ingredientKey(name: string): string {
  const p = findProduct(name);
  return p ? p.name.toLocaleLowerCase('de-DE') : cleanName(name).toLocaleLowerCase('de-DE');
}

const STAPLE = /^(salz|pfeffer|.*\bpfeffer\b.*|salz und pfeffer|zucker|wasser|eiswasser|.*öl|öl)$/;
/** Usually at home: catalog products marked "vorrat", otherwise salt, pepper, oil and water by name. */
export const isStaple = (key: string) => findProduct(key)?.pantry ?? (STAPLE.test(key) && !/pfefferschote|paprika/.test(key));

const UNIT_PLURAL: Record<string, string> = { can: 'Dosen', clove: 'Zehen', slice: 'Scheiben', sprig: 'Zweige', leaf: 'Blätter' };

/** Shop-friendly rounding: whole pieces, grams and ml rounded up to 5 or 10. */
function buyQuantity(amount: number, unit: string): string {
  if (unit === 'g' || unit === 'ml') {
    if (amount >= 1000) {
      const big = Math.ceil(amount / 100) / 10;
      return formatQuantity({ amount: big, unit: unit === 'g' ? 'kg' : 'l' });
    }
    const step = amount < 100 ? 5 : 10;
    return formatQuantity({ amount: Math.max(step, Math.ceil(amount / step - 0.001) * step), unit });
  }
  const whole = Math.max(1, Math.ceil(amount - 0.05));
  if (unit === 'pc') return String(whole);
  return whole > 1 && UNIT_PLURAL[unit] ? `${whole} ${UNIT_PLURAL[unit]}` : formatQuantity({ amount: whole, unit });
}

interface Acc {
  product?: Product;
  name: string;
  aisle: Aisle;
  staple: boolean;
  /** In the product's buy unit. */
  total: number;
  /** Amounts that could not be converted, per unit. */
  other: Map<string, number>;
  recipes: Set<string>;
}

/** Builds the shopping list for the visible days and meals of a plan, scaled to each entry's servings. */
export function buildShoppingList(
  plan: Pick<WeekPlan, 'days' | 'meals'>,
  entries: PlanEntry[],
  recipes: Map<number, Recipe>,
): ShoppingLine[] {
  const lines = new Map<string, Acc>();
  const line = (key: string, make: () => Omit<Acc, 'total' | 'other' | 'recipes'>) => {
    let l = lines.get(key);
    if (!l) lines.set(key, (l = { ...make(), total: 0, other: new Map(), recipes: new Set() }));
    return l;
  };

  for (const entry of entries) {
    if (!plan.days.includes(entry.day) || !plan.meals.includes(entry.meal)) continue;
    const recipe = recipes.get(entry.recipeId);
    if (!recipe) continue;
    const factor = entry.servings / recipe.servings;
    // Parts of one product within a recipe (3 Eigelb and 3 Eiweiß come from the same 3 eggs).
    const parts = new Map<Acc, Map<string, number>>();

    for (const ing of recipe.ingredients) {
      let product = findProduct(ing.name);
      if (ing.unit === 'can' && product && product.buy !== 'can' && product.canned) product = PRODUCT_BY_NAME.get(product.canned) ?? product;
      let part = 'whole';
      if (product?.partOf) {
        part = product.name;
        product = PRODUCT_BY_NAME.get(product.partOf) ?? product;
      }

      if (product?.skip) continue;
      let acc: Acc;
      if (product) {
        const p = product;
        acc = line(p.name.toLocaleLowerCase('de-DE'), () => ({ product: p, name: p.name, aisle: p.aisle, staple: p.pantry }));
      } else {
        const name = cleanName(ing.name);
        if (!name) continue;
        const key = name.toLocaleLowerCase('de-DE');
        acc = line(key, () => ({ name, aisle: 'other', staple: isStaple(key) }));
      }
      acc.recipes.add(recipe.title);
      if (ing.amount === undefined) continue;

      const amount = ing.amount * factor;
      const converted = acc.product ? toBuyUnit(acc.product, amount, ing.unit) : undefined;
      if (converted !== undefined) {
        const byPart = parts.get(acc) ?? new Map<string, number>();
        byPart.set(part, (byPart.get(part) ?? 0) + converted);
        parts.set(acc, byPart);
      } else {
        const [unit, toBase] = BASE[ing.unit ?? ''] ?? [ing.unit ?? '', 1];
        acc.other.set(unit, (acc.other.get(unit) ?? 0) + amount * toBase);
      }
    }

    for (const [acc, byPart] of parts) {
      const whole = byPart.get('whole') ?? 0;
      byPart.delete('whole');
      acc.total += whole + Math.max(0, ...byPart.values());
    }
  }

  return [...lines]
    .map(([key, l]) => {
      const quantities: string[] = [];
      // Spices: a gram figure does not help at the shelf, only whether there is enough at home.
      const counted = !(l.product?.pantry && l.product.buy === 'g');
      if (counted && l.product && l.total > 0) quantities.push(buyQuantity(l.total, l.product.buy));
      for (const [unit, amount] of l.other) if (counted && amount > 0) quantities.push(unit === 'g' || unit === 'ml' ? buyQuantity(amount, unit) : formatQuantity({ amount, unit: unit || undefined }));
      const name = l.product ? ingredientName(l.product.name, l.total || undefined, l.total ? l.product.buy : undefined) : l.name;
      return { key, name, quantity: quantities.join(' + '), recipes: [...l.recipes].sort(), staple: l.staple, aisle: l.aisle };
    })
    .sort((a, b) => AISLE_ORDER.indexOf(a.aisle) - AISLE_ORDER.indexOf(b.aisle) || a.name.localeCompare(b.name, 'de'));
}

/** Aisle of a typed-in item ("Milch" > Kühlregal), for sorting manual entries. */
export const aisleOf = (name: string): Aisle => findProduct(name)?.aisle ?? 'other';

/** Plain text for messengers and notes apps; ticked items are left out. */
export function shoppingText(title: string, lines: { name: string; quantity: string }[]): string {
  return [title, '', ...lines.map((l) => `- ${[l.quantity, l.name].filter(Boolean).join(' ')}`)].join('\n');
}
