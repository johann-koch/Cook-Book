import { describe, expect, it } from 'vitest';
import type { Recipe } from '../db/db';
import { SEED_RECIPES } from '../db/seed/data';
import { filterRecipes, ingredientOptions } from './search';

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

describe('ingredient search', () => {
  const all = SEED_RECIPES.map((r, i) => ({ ...r, id: i + 1, createdAt: i }) as Recipe);
  it('needs every chosen product or group', () => {
    // Groups: "Nudeln" finds Spaghetti, "Schweinefleisch" finds Guanciale.
    const found = filterRecipes(all, '', undefined, [], ['Nudeln', 'Schweinefleisch', 'Ei']);
    expect(titles(found)).toContain('Spaghetti Carbonara');
    expect(titles(found)).not.toContain('Hummus');
    // Eigelb counts as Ei: Carbonara uses yolks and one egg.
    expect(titles(filterRecipes(all, '', undefined, [], ['Ei']))).toContain('Spaghetti Carbonara');
    expect(filterRecipes(all, '', undefined, [], ['Schlagsahne', 'Nudeln', 'Schweinefleisch']).every((r) => r.ingredients.some((i) => i.name === 'Schlagsahne'))).toBe(true);
    expect(filterRecipes(all, '', undefined, [], ['Drachenfrucht'])).toHaveLength(0);
  });

  it('offers groups first, then ingredients by aisle, with counts and without water', () => {
    const { groups, aisles } = ingredientOptions(all);
    expect(groups.map((g) => g.term)).toEqual(expect.arrayContaining(['Nudeln', 'Schweinefleisch', 'Käse']));
    expect(aisles[0]![0]).toBe('produce');
    const terms = aisles.flatMap(([, o]) => o.map((x) => x.term));
    expect(terms).toContain('Schlagsahne');
    expect(terms).not.toContain('Wasser');
    expect(terms).not.toContain('Eigelb');
    const carb = ingredientOptions(filterRecipes(all, '', undefined, [], ['Guanciale']));
    expect(carb.aisles.flatMap(([, o]) => o).find((o) => o.term === 'Pecorino')?.count).toBe(1);
  });
});
