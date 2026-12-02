import type { Nutrition } from '../db/db';

/** Energy from the macronutrients (Atwater factors). Alcohol and fiber are left out. */
export const kcalFromMacros = (n: Pick<Nutrition, 'protein' | 'carbs' | 'fat'>) => 4 * n.protein + 4 * n.carbs + 9 * n.fat;

/** Plausibility of values for ONE serving. Returns readable problems, empty when fine. */
export function checkNutrition(n: Nutrition): string[] {
  const problems: string[] = [];
  if (n.kcal < 5 || n.kcal > 2000) problems.push(`${n.kcal} kcal pro Portion sind unrealistisch.`);
  if (n.protein > 150 || n.carbs > 300 || n.fat > 200) problems.push('Ein Nährstoff ist für eine Portion unrealistisch hoch.');
  const macros = kcalFromMacros(n);
  if (Math.abs(n.kcal - macros) > Math.max(50, n.kcal * 0.2)) {
    problems.push(`kcal passen nicht zu Eiweiß, Kohlenhydraten und Fett (daraus ergeben sich ca. ${Math.round(macros)} kcal).`);
  }
  if ((n.sugar ?? 0) > n.carbs + 1) problems.push('Mehr Zucker als Kohlenhydrate.');
  if ((n.fiber ?? 0) > 60) problems.push('Ballaststoffe unrealistisch hoch.');
  if ((n.salt ?? 0) > 20) problems.push('Salz unrealistisch hoch.');
  return problems;
}

/** One decimal at most, German format: 12.5 → "12,5", 12 → "12". */
export const formatNutrient = (v: number) => (Math.round(v * 10) / 10).toLocaleString('de-DE');

export const NUTRIENTS = [
  { key: 'kcal', label: 'Kalorien', unit: 'kcal' },
  { key: 'protein', label: 'Eiweiß', unit: 'g' },
  { key: 'carbs', label: 'Kohlenhydrate', unit: 'g' },
  { key: 'fat', label: 'Fett', unit: 'g' },
  { key: 'fiber', label: 'Ballaststoffe', unit: 'g' },
  { key: 'sugar', label: 'davon Zucker', unit: 'g' },
  { key: 'salt', label: 'Salz', unit: 'g' },
] as const;
export type NutrientKey = (typeof NUTRIENTS)[number]['key'];
