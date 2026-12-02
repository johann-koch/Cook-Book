import { describe, expect, it } from 'vitest';
import type { Recipe } from '../db/db';
import { SEED_RECIPES } from '../db/seed/data';
import { emptyDraft, emptyStep, fromDraft, toDraft } from './draft';

describe('draft', () => {
  it.each(SEED_RECIPES.map((r) => [r.title, r] as const))('round-trips %s', (_title, data) => {
    const { language: _l, ...rest } = data;
    const { recipe: back, problems } = fromDraft(toDraft({ ...data, id: 1, createdAt: 0 } as Recipe));
    expect(problems).toEqual([]);
    expect(back).toEqual(rest);
  });

  it('round-trips trainer data', () => {
    const recipe = {
      ...SEED_RECIPES[0]!,
      id: 1,
      cookbookIds: [],
      createdAt: 0,
      trainer: { targetMinutes: 20, skills: ['Emulsion'], miseEnPlace: ['a', 'b'], workflow: ['c'], progression: [] },
      steps: [{ text: 'x', technique: 't', mistake: 'm', speed: 's', check: 'c', tip: 'tip' }],
    } as Recipe;
    const back = fromDraft(toDraft(recipe)).recipe!;
    expect(back.trainer).toEqual(recipe.trainer);
    expect(back.steps).toEqual(recipe.steps);
  });

  it('reports missing title and steps', () => {
    expect(fromDraft(emptyDraft()).problems).toEqual(['Titel fehlt.', 'Mindestens ein Schritt fehlt.']);
  });

  it('parses comma decimals, normalizes units, drops empty rows', () => {
    const d = emptyDraft();
    d.title = 'Test';
    d.steps = [{ ...emptyStep(), text: 'Machen', minutes: '5', speed: ' Schneller! ' }, { ...emptyStep(), text: '  ' }];
    d.ingredients = [
      { amount: '0,5', unit: 'Teelöffel', name: 'Salz', note: '', group: '' },
      { amount: '', unit: '', name: '', note: '', group: '' },
    ];
    d.tags = ['Schnell', 'schnell', ' '];
    const { recipe } = fromDraft(d);
    expect(recipe?.ingredients).toEqual([{ name: 'Salz', amount: 0.5, unit: 'tsp' }]);
    expect(recipe?.steps).toEqual([{ text: 'Machen', minutes: 5, speed: 'Schneller!' }]);
    expect(recipe?.trainer).toBeUndefined();
    expect(recipe?.tags).toEqual(['schnell']);
  });
});
