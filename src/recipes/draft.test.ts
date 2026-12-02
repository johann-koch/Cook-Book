import { describe, expect, it } from 'vitest';
import type { Recipe } from '../db/db';
import { SEED_RECIPES } from '../db/seed';
import { emptyDraft, fromDraft, toDraft } from './draft';

describe('draft', () => {
  it('round-trips a recipe', () => {
    const recipe = { ...SEED_RECIPES[1]!, id: 1, createdAt: 0 } as Recipe;
    const { recipe: back, problems } = fromDraft(toDraft(recipe));
    expect(problems).toEqual([]);
    const { id: _id, createdAt: _c, cookbookId: _b, ...data } = recipe;
    expect(back).toEqual(data);
  });

  it('reports missing title and steps', () => {
    expect(fromDraft(emptyDraft()).problems).toEqual(['Titel fehlt.', 'Mindestens ein Schritt fehlt.']);
  });

  it('parses comma decimals, normalizes units, drops empty rows', () => {
    const d = emptyDraft();
    d.title = 'Test';
    d.steps = [{ text: 'Machen', minutes: '5', tip: '' }, { text: '  ', minutes: '', tip: '' }];
    d.ingredients = [
      { amount: '0,5', unit: 'Teelöffel', name: 'Salz', note: '', group: '' },
      { amount: '', unit: '', name: '', note: '', group: '' },
    ];
    d.tags = 'Schnell, schnell, ';
    const { recipe } = fromDraft(d);
    expect(recipe?.ingredients).toEqual([{ name: 'Salz', amount: 0.5, unit: 'tsp' }]);
    expect(recipe?.steps).toEqual([{ text: 'Machen', minutes: 5 }]);
    expect(recipe?.tags).toEqual(['schnell']);
  });
});
