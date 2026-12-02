import { describe, expect, it } from 'vitest';
import type { Recipe } from '../db/db';
import { SEED_RECIPES } from '../db/seed/data';
import { filterRecipes } from './search';

const SAMPLE = ['Overnight Oats mit Beeren', 'Kürbissuppe mit Ingwer', 'Spaghetti Carbonara'];
const recipes = SEED_RECIPES.filter((r) => SAMPLE.includes(r.title)).map((r, i) => ({ ...r, id: i + 1, createdAt: i }) as Recipe);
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
    expect(titles(filterRecipes(recipes, '', 'soup'))).toEqual(['Kürbissuppe mit Ingwer']);
    expect(filterRecipes(recipes, 'pasta', 'soup')).toHaveLength(0);
  });
  it('needs every chosen tag', () => {
    expect(titles(filterRecipes(recipes, '', undefined, ['vegetarisch']))).toEqual(['Overnight Oats mit Beeren', 'Kürbissuppe mit Ingwer']);
    expect(titles(filterRecipes(recipes, '', undefined, ['vegetarisch', 'schnell']))).toEqual(['Overnight Oats mit Beeren']);
  });
});
