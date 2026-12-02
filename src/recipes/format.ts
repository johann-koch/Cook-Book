import type { Ingredient } from '../db/db';

const FRACTIONS: [number, string][] = [
  [0.25, '¼'],
  [1 / 3, '⅓'],
  [0.5, '½'],
  [2 / 3, '⅔'],
  [0.75, '¾'],
];

/** Units counted in pieces or spoons get fractions; weights and volumes get round numbers. */
const COUNT_UNITS = new Set(['', 'stk', 'stück', 'el', 'tl', 'prise', 'bund', 'zehe', 'dose', 'pck', 'päckchen', 'scheibe', 'tasse', 'becher', 'zweig', 'handvoll', 'msp']);

const decimal = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });

export function formatAmount(amount: number, unit = ''): string {
  if (amount <= 0 || !Number.isFinite(amount)) return '';
  if (COUNT_UNITS.has(unit.trim().toLowerCase())) {
    const whole = Math.floor(amount);
    const rest = amount - whole;
    if (rest < 0.1) return String(whole || decimal(amount));
    if (rest > 0.9) return String(whole + 1);
    const [, sign] = FRACTIONS.reduce((best, f) => (Math.abs(f[0] - rest) < Math.abs(best[0] - rest) ? f : best));
    return whole ? `${whole} ${sign}` : sign;
  }
  if (amount >= 100) return String(Math.round(amount / 5) * 5);
  if (amount >= 10) return String(Math.round(amount));
  return decimal(amount);
}

/** "200 g", "½ TL", "" when no amount is given. */
export function formatQuantity(ing: Pick<Ingredient, 'amount' | 'unit'>, factor = 1): string {
  if (ing.amount === undefined) return ing.unit ?? '';
  const amount = formatAmount(ing.amount * factor, ing.unit);
  return [amount, ing.unit].filter(Boolean).join(' ');
}

export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} Min.`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} Std. ${m} Min.` : `${h} Std.`;
}

/** Groups ingredients by their optional `group`, keeping order of first appearance. */
export function groupIngredients(ingredients: Ingredient[]): { group?: string; items: Ingredient[] }[] {
  const groups: { group?: string; items: Ingredient[] }[] = [];
  for (const ing of ingredients) {
    const last = groups.find((g) => g.group === ing.group);
    if (last) last.items.push(ing);
    else groups.push({ group: ing.group, items: [ing] });
  }
  return groups;
}
