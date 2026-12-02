import { describe, expect, it } from 'vitest';
import type { Recipe } from '../db/db';
import { SEED_RECIPES } from '../db/seed';
import { filterRecipes } from './search';

const recipes = SEED_RECIPES.map((r, i) => ({ ...r, id: i + 1, createdAt: i }) as Recipe);
const titles = (rs: Recipe[]) => rs.map((r) => r.title);

describe('filterRecipes', () => {
  it('returns all without query', () => {
    expect(filterRecipes(recipes, '  ')).toHaveLength(3);
  });
  it('matches title, ingredient and tag, case and accent insensitive', () => {
    expect(titles(filterRecipes(recipes, 'kurbis'))).toEqual(['Kürbissuppe mit Ingwer']);
    expect(titles(filterRecipes(recipes, 'PECORINO'))).toEqual(['Spaghetti Carbonara']);
    expect(titles(filterRecipes(recipes, 'vegetarisch schnell'))).toEqual(['Overnight Oats mit Beeren']);
  });
  it('filters by category', () => {
    expect(titles(filterRecipes(recipes, '', 'Suppe'))).toEqual(['Kürbissuppe mit Ingwer']);
    expect(filterRecipes(recipes, 'pasta', 'Suppe')).toHaveLength(0);
  });
});
