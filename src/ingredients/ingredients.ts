import type { Ingredient } from '../db/db';
import { AISLES, CATALOG_TEXT, type Aisle } from './catalog';

export interface Product {
  name: string;
  plural?: string;
  aisle: Aisle;
  /** Unit the shopping list counts in. */
  buy: string;
  /** Grams (or ml) of one buy unit, for pieces, cans and packs. */
  size?: number;
  /** One recipe unit in buy units, e.g. { tbsp: 15 } for milk in ml. */
  per: Record<string, number>;
  pantry: boolean;
  /** Never on the shopping list (water, ice). */
  skip: boolean;
  /** Bought as this product (Eigelb is bought as Ei). */
  partOf?: string;
  /** Product bought instead when a recipe counts it in cans (fresh tomatoes > canned tomatoes). */
  canned?: string;
  aliases: string[];
  /** Groups for the ingredient search ("Nudeln", "Schweinefleisch"). */
  groups: string[];
}

const lower = (s: string) => s.toLocaleLowerCase('de-DE').replace(/\s+/g, ' ').trim();

function parseCatalog(text: string): Product[] {
  const products: Product[] = [];
  let aisle: Aisle = 'other';
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('## ')) {
      aisle = line.slice(3).trim() as Aisle;
      continue;
    }
    const [names = '', spec = '', aliases = ''] = line.split('|').map((s) => s.trim());
    const [name = '', plural] = names.split(';').map((s) => s.trim());
    // "dose=" is always last and may contain spaces ("dose=gehackte Tomaten").
    const [head = '', canned] = spec.split(/\s*dose=/);
    const [buy = 'g', ...options] = head.split(/\s+/);
    const product: Product = { name, plural, aisle, buy, per: {}, pantry: false, skip: false, groups: [], aliases: aliases ? aliases.split(',').map((a) => a.trim()) : [] };
    for (const o of options) {
      if (o === 'vorrat') product.pantry = true;
      else if (o === 'ohne') product.skip = true;
      else if (o.startsWith('art=')) product.groups = o.slice(4).split(',');
      else if (o.startsWith('teil=')) product.partOf = o.slice(5);
      else if (/^\d+(\.\d+)?g$/.test(o)) product.size = Number(o.slice(0, -1));
      else if (o.includes('=')) {
        const [unit, value] = o.split('=');
        product.per[unit!] = Number(value);
      }
    }
    if (canned) product.canned = canned.trim();
    products.push(product);
  }
  return products;
}

export const PRODUCTS = parseCatalog(CATALOG_TEXT);
const BY_NAME = new Map<string, Product>();
for (const p of PRODUCTS) for (const n of [p.name, p.plural, ...p.aliases]) if (n && !BY_NAME.has(lower(n))) BY_NAME.set(lower(n), p);

/** Words that describe an ingredient without making it another product to buy. */
const DESCRIPTORS = new RegExp(
  '^(?:' +
    [
      'sehr', 'frisch\\w*', 'reif\\w*', 'klein\\w*', 'groß\\w*', 'kalt\\w*', 'warm\\w*', 'zimmerwarm\\w*', 'weich\\w*', 'gemahlen\\w*',
      'getrocknet\\w*', 'gerieben\\w*', 'gehackt\\w*', 'fein\\w*', 'grob\\w*', 'bio', 'festkochend\\w*', 'mehligkochend\\w*',
      'vorwiegend', 'ungesalzen\\w*', 'gesalzen\\w*', 'geröstet\\w*', 'tk', 'tiefgekühlt\\w*', 'geschmolzen\\w*', 'ganz\\w*', 'gekocht\\w*',
      'ungesüßt\\w*', 'abgekühlt\\w*', 'trocken\\w*', 'natives?', 'extra', 'heiß\\w*', 'lauwarm\\w*', 'zerlassen\\w*', 'bunt\\w*',
    ].join('|') +
    ')$',
);

/** Phrases after the product that say how it is used, not what to buy. */
const TRAILING = /\s+(?:vom vortag|am stück|zum \S+|für \S+(?: \S+)?|mit haut|ohne haut|ohne \S+|nach geschmack|zum bestreuen|zum garnieren)$/i;

/** "Eier, zimmerwarm" and "Haferflocken (zart)" become "eier" and "haferflocken". */
const clean = (name: string) => lower(name.replace(/\([^)]*\)/g, ' ').split(',')[0]!);

/** The product an ingredient name stands for, or undefined if it is not in the catalog. */
export function findProduct(name: string): Product | undefined {
  const exact = BY_NAME.get(lower(name));
  if (exact) return exact;
  const base = clean(name)
    .replace(/^bio-/, '')
    .split(/\s+oder\s+|\//)[0]!
    .replace(TRAILING, '')
    .trim();
  const hit = BY_NAME.get(base);
  if (hit) return hit;
  const words = base.split(' ').filter((w) => !DESCRIPTORS.test(w));
  for (let i = 0; i < words.length; i++) {
    const found = BY_NAME.get(words.slice(i).join(' '));
    if (found) return found;
  }
  return undefined;
}

/** Name in the form that fits the amount: "1 Zwiebel", "3 Zwiebeln", "200 g Zwiebeln". */
export function ingredientName(name: string, amount: number | undefined, unit: string | undefined): string {
  const p = BY_NAME.get(lower(name));
  if (!p?.plural || lower(name) !== lower(p.name) || amount === undefined) return name;
  const single = amount <= 1 && (!unit || unit === 'pc');
  return single ? name : name === p.name ? p.plural : p.plural.toLocaleLowerCase('de-DE');
}

const joinNotes = (...notes: (string | undefined)[]) => notes.map((n) => n?.trim()).filter(Boolean).join(', ') || undefined;

/**
 * One ingredient per entry, in the catalog's spelling, with descriptions in the note:
 * "Eier, zimmerwarm" > Ei (zimmerwarm); "Milch/Schlagsahne" > Milch (oder Schlagsahne);
 * "Salz und Pfeffer" without amount > Salz + Pfeffer.
 */
export function normalizeIngredient(ing: Ingredient): Ingredient[] {
  const raw = ing.name.trim();
  if (!raw) return [];

  // Several ingredients without an amount: split, but only if every part is a known product.
  if (ing.amount === undefined) {
    const parts = raw.split(/\s*,\s*|\s+und\s+|\s*&\s*/).filter(Boolean);
    if (parts.length > 1 && parts.every((p) => BY_NAME.has(lower(p)))) {
      return parts.map((p) => ({ ...strip(ing), name: BY_NAME.get(lower(p))!.name, ...(ing.group ? { group: ing.group } : {}) }));
    }
  }

  let name = raw;
  const notes: string[] = [];
  if (!BY_NAME.has(lower(name))) {
    const paren = name.match(/\(([^)]*)\)/);
    if (paren) {
      notes.push(paren[1]!.trim());
      name = name.replace(paren[0], ' ').replace(/\s+/g, ' ').trim();
    }
    const comma = name.indexOf(',');
    if (comma > 0) {
      notes.unshift(name.slice(comma + 1).trim());
      name = name.slice(0, comma).trim();
    }
    const trailing = name.match(TRAILING);
    if (trailing && BY_NAME.has(lower(name.slice(0, trailing.index)))) {
      notes.push(trailing[0].trim());
      name = name.slice(0, trailing.index).trim();
    }
    const alt = name.match(/^(.+?)(?:\s+oder\s+|\s*\/\s*(?=[A-Za-zÄÖÜäöü]))(.+)$/);
    if (alt && !BY_NAME.has(lower(name))) {
      name = alt[1]!.trim();
      notes.push(`oder ${alt[2]!.trim()}`);
    }
  }

  const product = BY_NAME.get(lower(name));
  let unit = ing.unit;
  if (product) {
    name = product.name;
    // "1 Stk Knoblauchzehe" > "1 Zehe Knoblauch".
    if (unit === 'pc' && product.buy === 'clove') unit = 'clove';
  }
  const out: Ingredient = { ...strip(ing), name };
  if (unit) out.unit = unit;
  const note = joinNotes(...notes, ing.note);
  if (note) out.note = note;
  return [out];
}

/** Ingredient without name, unit and note, keeping amount and group. */
function strip(ing: Ingredient): Omit<Ingredient, 'name'> {
  const { name: _n, unit: _u, note: _o, ...rest } = ing;
  return rest;
}

export const normalizeIngredients = (list: Ingredient[]): Ingredient[] => list.flatMap(normalizeIngredient);

/** Groups of the catalog, for the ingredient search. */
export const GROUPS = [...new Set(PRODUCTS.flatMap((p) => p.groups))];

/**
 * What an ingredient list can be searched by: products ("Ei" also for Eigelb), their groups ("Nudeln"),
 * and the plain name of unknown ingredients. Water and the like are left out.
 */
export function ingredientTerms(ingredients: readonly Pick<Ingredient, 'name'>[]): Set<string> {
  const terms = new Set<string>();
  for (const ing of ingredients) {
    const p = findProduct(ing.name);
    if (p?.skip) continue;
    if (!p) {
      const name = ing.name.replace(/\([^)]*\)/g, ' ').split(',')[0]!.replace(/\s+/g, ' ').trim();
      if (name) terms.add(name);
      continue;
    }
    terms.add(p.partOf ?? p.name);
    for (const g of p.groups) terms.add(g);
  }
  return terms;
}

const MASS: Record<string, number> = { mg: 0.001, g: 1, kg: 1000 };
const VOLUME: Record<string, number> = { ml: 1, cl: 10, dl: 100, l: 1000 };
const DEFAULT_PER: Record<string, number> = { tbsp: 15, tsp: 5, cup: 250, pinch: 0, knifetip: 0 };

/** Amount in the product's buy unit, or undefined when the units cannot be converted. */
export function toBuyUnit(p: Product, amount: number, unit: string | undefined): number | undefined {
  const u = unit ?? 'pc';
  if (u === p.buy) return amount;
  if (p.per[u] !== undefined) return amount * p.per[u];
  const grams = MASS[u] ?? VOLUME[u];
  const weighed = p.buy === 'g' || p.buy === 'ml';
  if (grams !== undefined) {
    if (weighed) return amount * grams;
    if (p.size) return (amount * grams) / p.size;
    return undefined;
  }
  if (weighed && u === 'pc' && p.size) return amount * p.size;
  if (weighed && DEFAULT_PER[u] !== undefined) return amount * DEFAULT_PER[u];
  if (!weighed && (u === 'pinch' || u === 'knifetip')) return 0;
  return undefined;
}

export const AISLE_ORDER = Object.keys(AISLES) as Aisle[];
export { AISLES, type Aisle };
