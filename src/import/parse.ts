import { CATEGORY_LABEL, type Category, type Nutrition, type Difficulty, type Ingredient, type Recipe, type Step, type Trainer } from '../db/db';
import { categoryFromText } from '../recipes/categories';
import { isUnitCode, normalizeUnit } from '../recipes/units';
import { normalizeTags } from '../tags/presets';
import { checkNutrition } from '../nutrition/nutrition';
import { normalizeIngredients } from '../ingredients/ingredients';

export type RecipeData = Omit<Recipe, 'id' | 'cookbookIds' | 'createdAt' | 'photo'>;

export interface ImportResult {
  recipes: RecipeData[];
  /** Blocking problems: these recipes were not recognized. */
  errors: string[];
  /** Fixed automatically, worth a look. */
  warnings: string[];
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Reads the first of several possible keys (German as requested by the prompt, English as fallback). */
function pick(o: Obj, ...keys: string[]): unknown {
  for (const k of keys) {
    for (const actual of Object.keys(o)) if (actual.toLowerCase() === k) return o[actual];
  }
  return undefined;
}

const str = (v: unknown): string | undefined => {
  if (typeof v === 'number') return String(v);
  if (typeof v !== 'string') return undefined;
  const s = v.trim();
  return s || undefined;
};

const UNICODE_FRACTIONS: Record<string, number> = { '¼': 0.25, '½': 0.5, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125 };

/** "0,5", "1/2", "1 1/2", "½", "1½", "2-3" (first value), numbers. Undefined if nothing usable. */
export function parseNumber(v: unknown): number | undefined {
  if (typeof v === 'number') return Number.isFinite(v) && v >= 0 ? v : undefined;
  if (typeof v !== 'string') return undefined;
  let s = v.trim().replace(/^ca\.?\s*/i, '');
  for (const [f, n] of Object.entries(UNICODE_FRACTIONS)) s = s.replace(f, ` ${n}`);
  s = s.trim();
  const frac = s.match(/^(\d+)\/(\d+)/);
  if (frac) return Number(frac[2]) ? Number(frac[1]) / Number(frac[2]) : undefined;
  const m = s.match(/^(\d*[.,]?\d+)(?:\s+(\d+)\/(\d+)|\s+(0?\.\d+))?/);
  if (!m) return undefined;
  let n = Number(m[1]!.replace(',', '.'));
  if (m[2] && m[3] && Number(m[3])) n += Number(m[2]) / Number(m[3]);
  if (m[4]) n += Number(m[4]);
  return Number.isFinite(n) ? n : undefined;
}

export const parseCategory = (v: unknown): Category | undefined => categoryFromText(str(v));

export function parseDifficulty(v: unknown): Difficulty | undefined {
  const n = parseNumber(v);
  if (n !== undefined) return n <= 1 ? 1 : n >= 3 ? 3 : 2;
  const s = str(v)?.toLowerCase() ?? '';
  if (/einfach|leicht|anfänger|easy/.test(s)) return 1;
  if (/mittel|medium|normal/.test(s)) return 2;
  if (/schwer|anspruchsvoll|profi|hard|difficult/.test(s)) return 3;
  return undefined;
}

/** "200 g Mehl, gesiebt" -> amount, unit, name, note. */
export function parseIngredientLine(line: string): Ingredient | undefined {
  const s = line.trim().replace(/^[-*•]\s*/, '');
  if (!s) return undefined;
  const m = s.match(/^((?:ca\.?\s*)?[\d.,/½¼¾⅓⅔⅛]+(?:\s+\d+\/\d+)?)\s*([A-Za-zäöüÄÖÜß]+\.?)?\s+(.*)$/);
  let amount: number | undefined;
  let unit: string | undefined;
  let rest = s;
  if (m) {
    amount = parseNumber(m[1]);
    const u = normalizeUnit(m[2]);
    // Only a known unit counts; otherwise the word belongs to the name ("2 Eier").
    if (isUnitCode(u)) unit = u;
    rest = unit ? m[3]! : `${m[2] ? `${m[2]} ` : ''}${m[3]!}`;
  }
  const [name, ...note] = rest.split(',');
  return { name: name!.trim(), amount, unit: amount === undefined ? undefined : unit, note: note.join(',').trim() || undefined };
}

function parseIngredient(v: unknown): Ingredient | undefined {
  if (typeof v === 'string') return parseIngredientLine(v);
  if (!isObj(v)) return undefined;
  const name = str(pick(v, 'name', 'zutat', 'ingredient', 'bezeichnung'));
  if (!name) return undefined;
  const amount = parseNumber(pick(v, 'menge', 'amount', 'anzahl', 'quantity'));
  const ing: Ingredient = { name };
  if (amount !== undefined && amount > 0) ing.amount = amount;
  const unit = normalizeUnit(str(pick(v, 'einheit', 'unit')));
  if (unit) ing.unit = unit;
  const note = str(pick(v, 'hinweis', 'notiz', 'note', 'anmerkung'));
  if (note) ing.note = note;
  const group = str(pick(v, 'gruppe', 'group', 'abschnitt'));
  if (group) ing.group = group;
  return ing;
}

function parseStep(v: unknown): Step | undefined {
  if (typeof v === 'string') return str(v) ? { text: v.trim() } : undefined;
  if (!isObj(v)) return undefined;
  const text = str(pick(v, 'text', 'schritt', 'anweisung', 'beschreibung', 'step', 'instruction'));
  if (!text) return undefined;
  const step: Step = { text };
  const minutes = parseNumber(pick(v, 'minutes', 'minuten', 'timer', 'dauer', 'zeit', 'duration'));
  if (minutes) step.minutes = Math.round(minutes);
  const optional: [keyof Step, string[]][] = [
    ['tip', ['tip', 'tipp', 'hinweis']],
    ['technique', ['technique', 'technik']],
    ['mistake', ['mistake', 'fehler', 'typischer_fehler']],
    ['speed', ['speed', 'faster', 'schneller', 'tempo']],
    ['check', ['check', 'kontrolle', 'erkennen', 'fertig_wenn']],
  ];
  for (const [field, keys] of optional) {
    const value = str(pick(v, ...keys));
    if (value) (step as unknown as Record<string, string>)[field] = value;
  }
  return step;
}

function list(v: unknown): unknown[] {
  if (Array.isArray(v)) return v;
  if (typeof v === 'string') return v.split(/\n+/);
  return [];
}

const textList = (v: unknown): string[] => list(v).map(str).filter((t): t is string => !!t);

function parseTrainer(v: unknown): Trainer | undefined {
  if (!isObj(v)) return undefined;
  const trainer: Trainer = {
    skills: textList(pick(v, 'skills', 'techniken', 'fähigkeiten')),
    miseEnPlace: textList(pick(v, 'mise_en_place', 'miseenplace', 'vorbereitung')),
    workflow: textList(pick(v, 'workflow', 'ablauf', 'parallel')),
    progression: textList(pick(v, 'progression', 'next_level', 'nächstes_mal', 'naechstes_mal')),
  };
  const target = parseNumber(pick(v, 'target_minutes', 'targetminutes', 'zielzeit_min', 'zielzeit'));
  if (target) trainer.targetMinutes = Math.round(target);
  const empty = !trainer.targetMinutes && Object.values(trainer).every((x) => Array.isArray(x) && x.length === 0);
  return empty ? undefined : trainer;
}

const NUTRIENT_KEYS: Record<Exclude<keyof Nutrition, 'note'>, string[]> = {
  kcal: ['kcal', 'calories', 'kalorien', 'energie', 'energy', 'energie_kcal'],
  protein: ['protein', 'eiweiss', 'eiweiß', 'protein_g', 'eiweiss_g'],
  carbs: ['carbs', 'kohlenhydrate', 'carbohydrates', 'kh', 'carbs_g', 'kohlenhydrate_g'],
  fat: ['fat', 'fett', 'fat_g', 'fett_g'],
  fiber: ['fiber', 'fibre', 'ballaststoffe', 'fiber_g'],
  sugar: ['sugar', 'zucker', 'sugar_g'],
  salt: ['salt', 'salz', 'salt_g'],
};

/** Values per serving. Incomplete or implausible values are reported; incomplete ones are dropped. */
function parseNutrition(v: unknown, name: string, warnings: string[]): Nutrition | undefined {
  if (!isObj(v)) return undefined;
  const values: Partial<Record<keyof typeof NUTRIENT_KEYS, number>> = {};
  for (const [key, aliases] of Object.entries(NUTRIENT_KEYS) as [keyof typeof NUTRIENT_KEYS, string[]][]) {
    const n = parseNumber(pick(v, ...aliases));
    if (n !== undefined && n >= 0) values[key] = Math.round(n * 10) / 10;
  }
  const { kcal, protein, carbs, fat, ...optional } = values;
  if (kcal === undefined || protein === undefined || carbs === undefined || fat === undefined) {
    warnings.push(`${name}: Nährwerte unvollständig (kcal, Eiweiß, Kohlenhydrate und Fett nötig), nicht übernommen.`);
    return undefined;
  }
  const nutrition: Nutrition = { kcal: Math.round(kcal), protein, carbs, fat, ...optional };
  const note = str(pick(v, 'note', 'rechenweg', 'calculation', 'basis', 'hinweis'));
  if (note) nutrition.note = note;
  for (const problem of checkNutrition(nutrition)) warnings.push(`${name}: Nährwerte prüfen. ${problem}`);
  return nutrition;
}

/** Validates one recipe object. Pushes messages, returns undefined when unusable. */
export function parseRecipe(o: unknown, label: string, errors: string[], warnings: string[]): RecipeData | undefined {
  if (!isObj(o)) {
    errors.push(`${label}: Kein Rezept-Objekt gefunden.`);
    return undefined;
  }
  const title = str(pick(o, 'titel', 'title', 'name'));
  const name = title ? `„${title}“` : label;
  const ingredients = normalizeIngredients(list(pick(o, 'zutaten', 'ingredients')).map(parseIngredient).filter((i) => i !== undefined));
  const steps = list(pick(o, 'schritte', 'zubereitung', 'steps', 'instructions')).map(parseStep).filter((s) => s !== undefined);

  const missing = [!title && 'Titel', steps.length === 0 && 'Schritte'].filter(Boolean);
  if (missing.length) {
    errors.push(`${name}: ${missing.join(' und ')} fehlen.`);
    return undefined;
  }
  if (ingredients.length === 0) warnings.push(`${name}: Keine Zutaten erkannt.`);

  const rawCategory = pick(o, 'kategorie', 'category');
  let category = parseCategory(rawCategory);
  if (!category) {
    category = 'main';
    warnings.push(`${name}: Kategorie ${str(rawCategory) ? `„${str(rawCategory)}“ unbekannt` : 'fehlt'}, „${CATEGORY_LABEL.main}“ gesetzt.`);
  }
  let servings = parseNumber(pick(o, 'portionen', 'servings', 'personen'));
  if (!servings || servings < 1) {
    servings = 4;
    warnings.push(`${name}: Portionen fehlen, 4 gesetzt.`);
  }
  let difficulty = parseDifficulty(pick(o, 'schwierigkeit', 'difficulty', 'level'));
  if (!difficulty) {
    difficulty = 2;
    warnings.push(`${name}: Schwierigkeit fehlt, „Mittel“ gesetzt.`);
  }
  const rawTags = pick(o, 'tags', 'stichworte', 'schlagworte');
  const tags = normalizeTags(
    (Array.isArray(rawTags) ? rawTags : (str(rawTags) ?? '').split(',')).map((t) => str(t)).filter((t): t is string => !!t),
  );

  const recipe: RecipeData = {
    title: title!,
    category,
    servings: Math.round(servings),
    prepMinutes: Math.round(parseNumber(pick(o, 'vorbereitung_min', 'vorbereitungszeit', 'prepminutes', 'prep_minutes', 'vorbereitung')) ?? 0),
    cookMinutes: Math.round(parseNumber(pick(o, 'kochzeit_min', 'kochzeit', 'garzeit', 'cookminutes', 'cook_minutes')) ?? 0),
    difficulty,
    tags,
    ingredients,
    steps,
  };
  const description = str(pick(o, 'beschreibung', 'description', 'kurzbeschreibung'));
  if (description) recipe.description = description;
  const source = str(pick(o, 'quelle', 'source'));
  if (source) recipe.source = source;
  const trainer = parseTrainer(pick(o, 'trainer', 'kochtrainer', 'coach'));
  if (trainer) recipe.trainer = trainer;
  const nutrition = parseNutrition(pick(o, 'nutrition', 'naehrwerte', 'nährwerte', 'nutrition_per_serving'), name, warnings);
  if (nutrition) recipe.nutrition = nutrition;
  return recipe;
}

/** Cuts the JSON out of an AI answer: removes code fences and any text around it. */
export function extractJson(text: string): string | undefined {
  const s = text.replace(/```(?:json)?/gi, '');
  const start = s.search(/[[{]/);
  if (start < 0) return undefined;
  const end = Math.max(s.lastIndexOf('}'), s.lastIndexOf(']'));
  // No closing bracket: keep the fragment so parsing reports a truncated answer.
  return s.slice(start, end > start ? end + 1 : undefined).replace(/,\s*([}\]])/g, '$1');
}

/** Strict parse first; then retry with typographic quotes as JSON quotes (some chat apps convert them). */
function parseJson(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    return JSON.parse(json.replace(/[“”]/g, '"'));
  }
}

export function parseImport(text: string): ImportResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const json = extractJson(text);
  if (!json) return { recipes: [], errors: ['Kein Rezept im Text gefunden. Bitte die komplette Antwort der KI einfügen.'], warnings };

  let data: unknown;
  try {
    data = parseJson(json);
  } catch {
    return {
      recipes: [],
      errors: ['Die Antwort ist unvollständig oder fehlerhaft. Bitte die KI bitten: „Gib nur das JSON vollständig aus.“ und erneut einfügen.'],
      warnings,
    };
  }
  if (isObj(data)) {
    const wrapped = pick(data, 'rezepte', 'recipes');
    data = Array.isArray(wrapped) ? wrapped : [data];
  }
  const items = data as unknown[];
  const recipes = items
    .map((item, i) => parseRecipe(item, items.length > 1 ? `Rezept ${i + 1}` : 'Rezept', errors, warnings))
    .filter((r) => r !== undefined);
  return { recipes, errors, warnings };
}
