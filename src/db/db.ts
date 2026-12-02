import Dexie, { type EntityTable } from 'dexie';

export const CATEGORIES = [
  'Frühstück',
  'Vorspeise',
  'Suppe',
  'Salat',
  'Hauptgericht',
  'Beilage',
  'Dessert',
  'Backen',
  'Snack',
  'Getränk',
] as const;
export type Category = (typeof CATEGORIES)[number];

export const MEALS = ['fruehstueck', 'mittag', 'abend'] as const;
export type Meal = (typeof MEALS)[number];
export const MEAL_LABEL: Record<Meal, string> = { fruehstueck: 'Frühstück', mittag: 'Mittag', abend: 'Abend' };

/** 1 = Anfänger, 2 = Fortgeschritten, 3 = Profi */
export type Difficulty = 1 | 2 | 3;
export const DIFFICULTY_LABEL: Record<Difficulty, string> = { 1: 'Einfach', 2: 'Mittel', 3: 'Anspruchsvoll' };

export interface Ingredient {
  name: string;
  amount?: number;
  unit?: string;
  note?: string;
  /** Optional sub-heading, e.g. "Für die Soße". */
  group?: string;
}

export interface Step {
  text: string;
  minutes?: number;
  /** Extra hint, shown collapsible: background for beginners, finesse for pros. */
  tip?: string;
}

export interface Cookbook {
  id: number;
  title: string;
  author?: string;
  description?: string;
  color: string;
  createdAt: number;
}

export interface Recipe {
  id: number;
  cookbookId?: number;
  title: string;
  description?: string;
  category: Category;
  servings: number;
  prepMinutes: number;
  cookMinutes: number;
  difficulty: Difficulty;
  tags: string[];
  ingredients: Ingredient[];
  steps: Step[];
  source?: string;
  createdAt: number;
}

export interface WeekPlan {
  id: number;
  name: string;
  /** Number of days, 1–7, labelled from Monday. */
  days: number;
  /** Meals shown in this plan, in MEALS order. */
  meals: Meal[];
  /** Default servings for new entries (people eating). */
  servings: number;
  createdAt: number;
}

export const DAY_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'] as const;
export const DAY_LONG = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'] as const;

export interface PlanEntry {
  id: number;
  planId: number;
  /** 0-based day index. */
  day: number;
  meal: Meal;
  recipeId: number;
  servings: number;
  order: number;
}

export interface ShoppingItem {
  id: number;
  planId: number;
  /** Normalized key of a generated item, or a free label for a manual item. */
  key: string;
  checked: boolean;
  manual: boolean;
}

export const db = new Dexie('cookbook-db') as Dexie & {
  cookbooks: EntityTable<Cookbook, 'id'>;
  recipes: EntityTable<Recipe, 'id'>;
  plans: EntityTable<WeekPlan, 'id'>;
  planEntries: EntityTable<PlanEntry, 'id'>;
  shopping: EntityTable<ShoppingItem, 'id'>;
};

// Bump the version and add .upgrade() for every schema change.
db.version(1).stores({
  cookbooks: '++id, title, createdAt',
  recipes: '++id, cookbookId, category, title, *tags, createdAt',
  plans: '++id, name, createdAt',
  planEntries: '++id, planId, recipeId, [planId+day+meal]',
  shopping: '++id, planId, [planId+key]',
});

export const totalMinutes = (r: Pick<Recipe, 'prepMinutes' | 'cookMinutes'>) => r.prepMinutes + r.cookMinutes;
