import { describe, expect, it } from 'vitest';
import type { Category, Recipe } from '../db/db';
import { DEFAULT_OPTIONS, generatePlan } from './generate';

let nextId = 1;
const recipe = (category: Category, extra: Partial<Recipe> = {}): Recipe => ({
  id: nextId++,
  title: `${category} ${nextId}`,
  category,
  servings: 2,
  prepMinutes: 10,
  cookMinutes: 10,
  difficulty: 1,
  tags: [],
  ingredients: [],
  steps: [{ text: 'x' }],
  cookbookIds: [],
  createdAt: 0,
  ...extra,
});

const plan = { id: 9, days: [0, 1, 2, 3, 4, 5, 6], meals: ['fruehstueck', 'mittag', 'abend'] as const, servings: 3 };
const mains = Array.from({ length: 10 }, () => recipe('main'));
const breakfasts = Array.from({ length: 3 }, () => recipe('breakfast'));
const soups = [recipe('soup'), recipe('soup', { cookMinutes: 120 })];
const all = [...mains, ...breakfasts, ...soups];

describe('generatePlan', () => {
  it('fills every day and meal with default courses', () => {
    const r = generatePlan({ ...plan, meals: [...plan.meals] }, all, [], DEFAULT_OPTIONS);
    expect(r.entries).toHaveLength(21);
    expect(r.entries.every((e) => e.planId === 9 && e.servings === 3)).toBe(true);
    expect(r.missing).toEqual([]);
  });

  it('does not repeat main dishes while enough exist', () => {
    const r = generatePlan({ ...plan, meals: ['mittag', 'abend'] }, all, [], { ...DEFAULT_OPTIONS });
    const ids = r.entries.map((e) => e.recipeId);
    // 14 slots, 10 mains: every main used at least once, none more than twice.
    const counts = [...new Set(ids)].map((id) => ids.filter((x) => x === id).length);
    expect(new Set(ids).size).toBe(10);
    expect(Math.max(...counts)).toBe(2);
  });

  it('supports several courses per meal in order and never twice in one meal', () => {
    const opts = { ...DEFAULT_OPTIONS, courses: { ...DEFAULT_OPTIONS.courses, abend: ['soup', 'main', 'main'] as Category[] } };
    const r = generatePlan({ ...plan, days: [0], meals: ['abend'] }, all, [], opts);
    expect(r.entries.map((e) => e.order)).toEqual([0, 1, 2]);
    expect(all.find((x) => x.id === r.entries[0]!.recipeId)!.category).toBe('soup');
    expect(r.entries[1]!.recipeId).not.toBe(r.entries[2]!.recipeId);
  });

  it('respects time and difficulty limits and reports missing categories', () => {
    const hard = recipe('salad', { difficulty: 3 });
    const opts = { ...DEFAULT_OPTIONS, maxMinutes: 30, maxDifficulty: 2 as const, courses: { fruehstueck: [], mittag: ['soup', 'salad'] as Category[], abend: [] } };
    const r = generatePlan({ ...plan, days: [0, 2, 4], meals: ['mittag'] }, [...all, hard], [], opts);
    expect(r.entries.every((e) => e.recipeId === soups[0]!.id)).toBe(true);
    expect(r.missing).toEqual(['salad']);
  });

  it('fills only empty meals in empty mode, replaces in all mode', () => {
    const existing = [{ day: 0, meal: 'mittag' as const, recipeId: mains[0]!.id }];
    const empty = generatePlan({ ...plan, days: [0], meals: ['mittag', 'abend'] }, all, existing, DEFAULT_OPTIONS);
    expect(empty.entries.map((e) => e.meal)).toEqual(['abend']);
    expect(empty.entries[0]!.recipeId).not.toBe(mains[0]!.id);
    expect(empty.replace).toBe(false);
    const replace = generatePlan({ ...plan, days: [0], meals: ['mittag', 'abend'] }, all, existing, { ...DEFAULT_OPTIONS, mode: 'all' });
    expect(replace.entries).toHaveLength(2);
    expect(replace.replace).toBe(true);
  });
});

describe('selected weekdays', () => {
  it('fills only the chosen days', () => {
    const r = generatePlan({ ...plan, days: [0, 1, 4], meals: ['abend'] }, all, [], DEFAULT_OPTIONS);
    expect([...new Set(r.entries.map((e) => e.day))]).toEqual([0, 1, 4]);
  });
});
