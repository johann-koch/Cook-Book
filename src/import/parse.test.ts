import { describe, expect, it } from 'vitest';
import { PROMPTS } from './prompt';
import { CATEGORIES } from '../i18n/labels';
import gulasch from './fixtures/ai-answer-gulasch.txt?raw';
import { extractJson, parseImport, parseIngredientLine, parseNumber } from './parse';

const minimal = { titel: 'Toast', kategorie: 'Snack', portionen: 1, schwierigkeit: 1, zutaten: [{ name: 'Brot', menge: 1, einheit: 'Scheibe' }], schritte: [{ text: 'Toasten.' }] };

describe('parseNumber', () => {
  it.each([
    [2, 2],
    ['0,5', 0.5],
    ['0.5', 0.5],
    ['1/2', 0.5],
    ['1 1/2', 1.5],
    ['½', 0.5],
    ['1½', 1.5],
    ['2-3', 2],
    ['ca. 200', 200],
    ['etwas', undefined],
    [null, undefined],
  ])('%s -> %s', (input, expected) => expect(parseNumber(input)).toBe(expected));
});

describe('parseIngredientLine', () => {
  it('splits amount, unit, name and note', () => {
    expect(parseIngredientLine('200 g Mehl, gesiebt')).toMatchObject({ amount: 200, unit: 'g', name: 'Mehl', note: 'gesiebt' });
    expect(parseIngredientLine('1 Esslöffel Öl')).toMatchObject({ amount: 1, unit: 'tbsp', name: 'Öl' });
    expect(parseIngredientLine('3 Eier')).toMatchObject({ amount: 3, unit: undefined, name: 'Eier' });
    expect(parseIngredientLine('Salz')).toMatchObject({ name: 'Salz', amount: undefined });
  });
});

describe('extractJson', () => {
  it('strips code fences and surrounding text', () => {
    expect(extractJson('Hier ist das Rezept:\n```json\n{"a":1}\n```\nGuten Appetit!')).toBe('{"a":1}');
  });
  it('removes trailing commas', () => {
    expect(JSON.parse(extractJson('{"a":[1,2,],}')!)).toEqual({ a: [1, 2] });
  });
});

describe('parseImport', () => {
  it.each(Object.entries(PROMPTS))('parses the example of the %s prompt including trainer data', (_, prompt) => {
    const r = parseImport(prompt.slice(prompt.indexOf('{"title"')));
    expect(r.errors).toEqual([]);
    expect(r.warnings).toEqual([]);
    const recipe = r.recipes[0]!;
    expect(recipe).toMatchObject({ category: 'breakfast', servings: 2, difficulty: 1, prepMinutes: 2, cookMinutes: 3 });
    expect(recipe.ingredients[0]).toEqual({ amount: 4, unit: 'pc', name: expect.any(String) });
    expect(recipe.ingredients[1]!.unit).toBe('tbsp');
    expect(recipe.steps[1]).toMatchObject({ minutes: 3, tip: expect.any(String), technique: expect.any(String), mistake: expect.any(String), check: expect.any(String) });
    expect(recipe.steps[0]!.speed).toBeTruthy();
    expect(recipe.trainer).toMatchObject({ targetMinutes: 5, skills: [expect.any(String)], miseEnPlace: expect.any(Array), workflow: expect.any(Array), progression: expect.any(Array) });
  });

  it('each prompt is written in its language and lists all categories', () => {
    expect(PROMPTS.de).toContain('Antworte NUR mit dem JSON');
    expect(PROMPTS.en).toContain('Reply ONLY with the JSON');
    for (const p of Object.values(PROMPTS)) for (const c of CATEGORIES) expect(p).toContain(c);
  });

  it('accepts arrays and {rezepte: [...]}', () => {
    expect(parseImport(JSON.stringify([minimal, minimal])).recipes).toHaveLength(2);
    expect(parseImport(JSON.stringify({ rezepte: [minimal] })).recipes).toHaveLength(1);
  });

  it('keeps German quotes inside texts', () => {
    const r = parseImport(JSON.stringify({ ...minimal, schritte: [{ text: 'Eine „Mehlschwitze“ herstellen.' }] }));
    expect(r.recipes[0]!.steps[0]!.text).toBe('Eine „Mehlschwitze“ herstellen.');
  });

  it('accepts typographic quotes as JSON quotes', () => {
    const r = parseImport(JSON.stringify(minimal).replace(/"/g, '”'));
    expect(r.recipes).toHaveLength(1);
  });

  it('accepts English keys, plain strings, text values and normalizes units', () => {
    const r = parseImport(
      JSON.stringify({
        title: 'Pancakes',
        category: 'breakfast',
        servings: '4',
        difficulty: 'easy',
        tags: 'süß, Schnell',
        ingredients: ['200 g Mehl', { name: 'Milch', amount: '0,3', unit: 'Liter' }],
        steps: ['Verrühren.', 'Ausbacken.'],
      }),
    );
    expect(r.errors).toEqual([]);
    expect(r.recipes[0]).toMatchObject({ category: 'breakfast', servings: 4, difficulty: 1, tags: ['süß', 'schnell'] });
    expect(r.recipes[0]!.ingredients[1]).toEqual({ name: 'Milch', amount: 0.3, unit: 'l' });
    expect(r.recipes[0]!.steps).toEqual([{ text: 'Verrühren.' }, { text: 'Ausbacken.' }]);
  });

  it('fills defaults with warnings', () => {
    const r = parseImport(JSON.stringify({ titel: 'X', kategorie: 'Fisch', schritte: ['a'] }));
    expect(r.recipes[0]).toMatchObject({ category: 'main', servings: 4, difficulty: 2, prepMinutes: 0 });
    expect(r.warnings).toHaveLength(4);
  });

  it('reports unusable recipes but keeps the good ones', () => {
    const r = parseImport(JSON.stringify([minimal, { titel: 'Ohne Schritte' }, 'quatsch']));
    expect(r.recipes).toHaveLength(1);
    expect(r.errors).toEqual(['„Ohne Schritte“: Schritte fehlen.', 'Rezept 3: Kein Rezept-Objekt gefunden.']);
  });

  it('explains broken or missing JSON', () => {
    expect(parseImport('Leider kann ich das nicht.').errors[0]).toMatch(/Kein Rezept/);
    expect(parseImport('{"titel": "abgeschnitten", "schritte": [').errors[0]).toMatch(/unvollständig/);
  });
});

describe('real AI answer', () => {
  it('parses a full answer produced from the prompt without warnings', () => {
    const r = parseImport(gulasch);
    expect(r.errors).toEqual([]);
    expect(r.warnings).toEqual([]);
    expect(r.recipes[0]).toMatchObject({ title: 'Rindergulasch', servings: 4, cookMinutes: 150, source: 'Testkochbuch, S. 112' });
    expect(r.recipes[0]!.ingredients).toHaveLength(10);
    expect(r.recipes[0]!.ingredients[6]).toEqual({ name: 'Rinderbrühe', amount: 0.5, unit: 'l' });
    expect(r.recipes[0]!.steps.filter((s) => s.tip)).toHaveLength(4);
  });
});
