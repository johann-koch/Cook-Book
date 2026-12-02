import type { Category, Difficulty, Recipe } from '../db/db';
import { parseNumber, type RecipeData } from '../import/parse';
import { normalizeUnit } from './units';
import { unitLabel } from '../i18n/labels';

/** Form state: numbers kept as text so "0,5" can be typed freely. */
export interface Draft {
  title: string;
  description: string;
  category: Category;
  servings: string;
  prepMinutes: string;
  cookMinutes: string;
  difficulty: Difficulty;
  tags: string;
  source: string;
  ingredients: { amount: string; unit: string; name: string; note: string; group: string }[];
  steps: { text: string; minutes: string; tip: string }[];
}

export const emptyIngredient = () => ({ amount: '', unit: '', name: '', note: '', group: '' });
export const emptyStep = () => ({ text: '', minutes: '', tip: '' });

export function emptyDraft(): Draft {
  return {
    title: '',
    description: '',
    category: 'main',
    servings: '4',
    prepMinutes: '',
    cookMinutes: '',
    difficulty: 1,
    tags: '',
    source: '',
    ingredients: [emptyIngredient()],
    steps: [emptyStep()],
  };
}

const numText = (n: number | undefined) => (n === undefined ? '' : String(Math.round(n * 1000) / 1000).replace('.', ','));

export function toDraft(r: Recipe): Draft {
  return {
    title: r.title,
    description: r.description ?? '',
    category: r.category,
    servings: String(r.servings),
    prepMinutes: r.prepMinutes ? String(r.prepMinutes) : '',
    cookMinutes: r.cookMinutes ? String(r.cookMinutes) : '',
    difficulty: r.difficulty,
    tags: r.tags.join(', '),
    source: r.source ?? '',
    ingredients: r.ingredients.map((i) => ({
      amount: numText(i.amount),
      unit: unitLabel(i.unit),
      name: i.name,
      note: i.note ?? '',
      group: i.group ?? '',
    })),
    steps: r.steps.map((s) => ({ text: s.text, minutes: s.minutes ? String(s.minutes) : '', tip: s.tip ?? '' })),
  };
}

/** Converts the form back; returns the list of problems instead when it is not saveable. */
export function fromDraft(d: Draft): { recipe?: RecipeData; problems: string[] } {
  const problems: string[] = [];
  if (!d.title.trim()) problems.push('Titel fehlt.');
  const steps = d.steps
    .filter((s) => s.text.trim())
    .map((s) => {
      const minutes = parseNumber(s.minutes);
      return { text: s.text.trim(), ...(minutes ? { minutes: Math.round(minutes) } : {}), ...(s.tip.trim() ? { tip: s.tip.trim() } : {}) };
    });
  if (!steps.length) problems.push('Mindestens ein Schritt fehlt.');
  const servings = parseNumber(d.servings);
  if (!servings || servings < 1) problems.push('Portionen müssen mindestens 1 sein.');
  if (problems.length) return { problems };

  const ingredients = d.ingredients
    .filter((i) => i.name.trim())
    .map((i) => {
      const amount = parseNumber(i.amount);
      const unit = normalizeUnit(i.unit);
      return {
        name: i.name.trim(),
        ...(amount ? { amount } : {}),
        ...(unit ? { unit } : {}),
        ...(i.note.trim() ? { note: i.note.trim() } : {}),
        ...(i.group.trim() ? { group: i.group.trim() } : {}),
      };
    });
  const recipe: RecipeData = {
    title: d.title.trim(),
    category: d.category,
    servings: Math.round(servings!),
    prepMinutes: Math.round(parseNumber(d.prepMinutes) ?? 0),
    cookMinutes: Math.round(parseNumber(d.cookMinutes) ?? 0),
    difficulty: d.difficulty,
    tags: [...new Set(d.tags.split(',').map((t) => t.trim().toLocaleLowerCase('de-DE')).filter(Boolean))],
    ingredients,
    steps,
  };
  if (d.description.trim()) recipe.description = d.description.trim();
  if (d.source.trim()) recipe.source = d.source.trim();
  return { recipe, problems };
}
