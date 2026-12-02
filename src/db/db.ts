import Dexie, { type EntityTable, type Transaction } from 'dexie';

import { CATEGORIES, MEALS, type Category, type Meal } from '../i18n/labels';
import type { Lang } from '../i18n/i18n';
import { categoryFromText } from '../recipes/categories';
import { normalizeUnit } from '../recipes/units';
import { normalizeIngredients } from '../ingredients/ingredients';

export { CATEGORIES, MEALS, type Category, type Meal };
export { CATEGORY_LABEL, DAY_LONG, DAY_SHORT, DIFFICULTY_LABEL, MEAL_LABEL } from '../i18n/labels';

/** 1 = beginner, 2 = intermediate, 3 = advanced */
export type Difficulty = 1 | 2 | 3;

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
  /** Trainer mode: how the technique works in detail. */
  technique?: string;
  /** Trainer mode: the typical mistake and how to avoid it. */
  mistake?: string;
  /** Trainer mode: how to do this step faster. */
  speed?: string;
  /** Trainer mode: sensory cue that the step is done right. */
  check?: string;
}

/** Recipe-level coaching for trainer mode. */
export interface Trainer {
  /** Realistic time for a practised cook. */
  targetMinutes?: number;
  /** Techniques this recipe trains, e.g. "Emulsion". */
  skills: string[];
  /** Everything to prepare before the heat goes on. */
  miseEnPlace: string[];
  /** Order and parallel work that saves time. */
  workflow: string[];
  /** How to level up next time. */
  progression: string[];
}

/** Estimated values for ONE serving; grams except kcal and salt (g). */
export interface Nutrition {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  sugar?: number;
  salt?: number;
  /** Short calculation path, so the values can be checked. */
  note?: string;
}

export interface Cookbook {
  id: number;
  title: string;
  author?: string;
  description?: string;
  color: string;
  /** Shown on the start page. */
  pinned?: boolean;
  createdAt: number;
}

export interface Recipe {
  id: number;
  /** Cookbooks the recipe is in, like a song in several playlists; empty = only under Rezepte. */
  cookbookIds: number[];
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
  trainer?: Trainer;
  /** Per serving, estimated. */
  nutrition?: Nutrition;
  /** Personal: in the favorites cookbook, not sent to friends. */
  favorite?: boolean;
  /** Set when the recipe has a photo (table photos); the time it was saved, so cached images refresh. */
  photo?: number;
  /** Language the recipe text is written in. */
  language?: Lang;
  createdAt: number;
}

export interface WeekPlan {
  id: number;
  name: string;
  /** Weekdays the plan covers, 0 = Monday, sorted; at least one. */
  days: number[];
  /** Meals shown in this plan, in MEALS order. */
  meals: Meal[];
  /** Default servings for new entries (people eating). */
  servings: number;
  /** Cover color (#rrggbb); older plans without one get a color from their id, see planColor. */
  color?: string;
  createdAt: number;
}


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

/** One run through trainer mode. */
export interface CookSession {
  id: number;
  recipeId: number;
  startedAt: number;
  totalSeconds: number;
  /** Seconds spent per step, same order as the recipe's steps. */
  stepSeconds: number[];
  /** 1 to 5 stars; only in sessions saved by older versions, no longer asked. */
  rating?: number;
  /** "Next time better": shown in the next briefing. */
  note?: string;
}

/**
 * A recipe photo, kept apart from the recipe so lists stay fast. Both images are already shrunk
 * (see src/photos/photos.ts); stored as ArrayBuffer, which every browser's IndexedDB handles.
 */
export interface Photo {
  recipeId: number;
  /** MIME type of both images, image/webp or image/jpeg. */
  type: string;
  full: ArrayBuffer;
  thumb: ArrayBuffer;
}

/** Small key-value store, e.g. which seed data was added. */
export interface Meta {
  key: string;
  value: unknown;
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
  sessions: EntityTable<CookSession, 'id'>;
  meta: EntityTable<Meta, 'key'>;
  photos: EntityTable<Photo, 'recipeId'>;
};

// Bump the version and add .upgrade() for every schema change.
db.version(1).stores({
  cookbooks: '++id, title, createdAt',
  recipes: '++id, cookbookId, category, title, *tags, createdAt',
  plans: '++id, name, createdAt',
  planEntries: '++id, planId, recipeId, [planId+day+meal]',
  shopping: '++id, planId, [planId+key]',
});

// v2: language-neutral category ids and unit codes; trainer sessions; meta store.
db.version(2)
  .stores({
    sessions: '++id, recipeId, startedAt',
    meta: 'key',
  })
  .upgrade(async (tx) => {
    await tx
      .table('recipes')
      .toCollection()
      .modify((r: Recipe) => {
        r.category = categoryFromText(r.category) ?? 'main';
        for (const ing of r.ingredients) {
          const unit = normalizeUnit(ing.unit);
          if (unit) ing.unit = unit;
          else delete ing.unit;
        }
      });
  });

// v3: plans pick individual weekdays instead of "the first n days".
db.version(3).upgrade(async (tx) => {
  await tx
    .table('plans')
    .toCollection()
    .modify((p: { days: number | number[] }) => {
      if (typeof p.days === 'number') p.days = Array.from({ length: Math.min(7, Math.max(1, p.days)) }, (_, d) => d);
    });
});

// v4: a recipe can be in several cookbooks (cookbookId -> cookbookIds).
db.version(4)
  .stores({ recipes: '++id, *cookbookIds, category, title, *tags, createdAt' })
  .upgrade(async (tx) => {
    await tx
      .table('recipes')
      .toCollection()
      .modify((r: Recipe & { cookbookId?: number }) => {
        r.cookbookIds = r.cookbookId !== undefined ? [r.cookbookId] : [];
        delete r.cookbookId;
      });
  });

// v5: recipe photos in their own table.
db.version(5).stores({ photos: 'recipeId' });

// v6: one product per ingredient in the catalog's spelling, descriptions in the note ("Eier, zimmerwarm" > Ei, zimmerwarm).
// v7: the same again after catalog names changed (Puderzucker > Staubzucker). Rename a product: add a version like this.
const normalizeAll = async (tx: Transaction) => {
  await tx
    .table('recipes')
    .toCollection()
    .modify((r: Recipe) => {
      if (Array.isArray(r.ingredients)) r.ingredients = normalizeIngredients(r.ingredients);
    });
};
db.version(6).upgrade(normalizeAll);
db.version(7).upgrade(normalizeAll);

export const totalMinutes = (r: Pick<Recipe, 'prepMinutes' | 'cookMinutes'>) => r.prepMinutes + r.cookMinutes;
