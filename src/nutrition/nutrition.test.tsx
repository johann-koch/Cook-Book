import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { db } from '../db/db';
import { seedIfEmpty } from '../db/seed';
import { parseImport } from '../import/parse';
import { checkNutrition } from './nutrition';

const byTitle = async (t: string) => (await db.recipes.where('title').equals(t).first())!;
const recipeJson = (nutrition: unknown) =>
  JSON.stringify({ title: 'Linsensalat', category: 'salad', servings: 2, difficulty: 1, ingredients: ['200 g Linsen'], steps: ['Mischen.'], nutrition });

describe('checkNutrition', () => {
  it('accepts consistent values and explains implausible ones', () => {
    expect(checkNutrition({ kcal: 380, protein: 14, carbs: 51, fat: 12 })).toEqual([]);
    expect(checkNutrition({ kcal: 900, protein: 14, carbs: 51, fat: 12 })[0]).toContain('ca. 368 kcal');
    expect(checkNutrition({ kcal: 3000, protein: 100, carbs: 400, fat: 150 }).join(' ')).toContain('unrealistisch');
    expect(checkNutrition({ kcal: 200, protein: 5, carbs: 30, fat: 7, sugar: 40 })).toEqual(['Mehr Zucker als Kohlenhydrate.']);
  });
});

describe('parsing nutrition from an AI answer', () => {
  it('reads values per serving, also with German keys and units in the text', () => {
    const r = parseImport(recipeJson({ kalorien: '310 kcal', eiweiss: '18,5 g', kohlenhydrate: 40, fett: 8, ballaststoffe: 9, rechenweg: 'Linsen 200 g: 620 kcal / 2' }));
    expect(r.warnings).toEqual([]);
    expect(r.recipes[0]!.nutrition).toEqual({ kcal: 310, protein: 18.5, carbs: 40, fat: 8, fiber: 9, note: 'Linsen 200 g: 620 kcal / 2' });
  });

  it('drops incomplete values and warns about implausible ones', () => {
    const incomplete = parseImport(recipeJson({ kcal: 310, protein: 18 }));
    expect(incomplete.recipes[0]!.nutrition).toBeUndefined();
    expect(incomplete.warnings[0]).toContain('unvollständig');
    const odd = parseImport(recipeJson({ kcal: 1200, protein: 18, carbs: 40, fat: 8 }));
    expect(odd.recipes[0]!.nutrition?.kcal).toBe(1200);
    expect(odd.warnings[0]).toContain('Nährwerte prüfen');
  });
});

describe('nutrition in the app', () => {
  it('shows values per serving that stay the same when the servings change', async () => {
    await seedIfEmpty();
    const oats = await byTitle('Overnight Oats mit Beeren');
    window.location.hash = `#/rezept/${oats.id}`;
    const user = userEvent.setup();
    render(<App />);
    const card = within(await screen.findByRole('region', { name: 'Nährwerte pro Portion' }));
    expect(card.getByText('380 kcal')).toBeInTheDocument();
    expect(card.getByText(/2 Portionen zusammen 760 kcal/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Mehr Portionen' }));
    expect(card.getByText('380 kcal')).toBeInTheDocument();
    expect(card.getByText(/3 Portionen zusammen 1.140 kcal/)).toBeInTheDocument();
  });

  it('asks to confirm the nutrition of an AI answer before saving', async () => {
    await seedIfEmpty();
    window.location.hash = '#/neu';
    const user = userEvent.setup();
    render(<App />);
    fireEvent.change(await screen.findByLabelText('Antwort der KI'), {
      target: { value: recipeJson({ kcal: 310, protein: 18, carbs: 40, fat: 8 }) },
    });
    expect(await screen.findByText(/310 kcal pro Portion/)).toBeInTheDocument();
    const save = screen.getByRole('button', { name: 'Rezept speichern' });
    expect(save).toBeDisabled();
    await user.click(screen.getByRole('checkbox', { name: /Nährwerte geprüft/ }));
    await user.click(save);
    expect(await screen.findByRole('heading', { name: 'Linsensalat' })).toBeInTheDocument();
    expect((await byTitle('Linsensalat')).nutrition?.kcal).toBe(310);
  });

  it('edits nutrition in the editor and needs the four main values', async () => {
    await seedIfEmpty();
    const hummus = await byTitle('Hummus');
    window.location.hash = `#/rezept/${hummus.id}/bearbeiten`;
    const user = userEvent.setup();
    render(<App />);
    const kcal = await screen.findByLabelText('Kalorien (kcal)');
    await user.clear(kcal);
    await user.type(kcal, '900');
    expect(screen.getByRole('status')).toHaveTextContent('Bitte prüfen');
    await user.clear(screen.getByLabelText('Fett (g)'));
    await user.click(screen.getByRole('button', { name: 'Speichern' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Nährwerte:');
    await user.type(screen.getByLabelText('Fett (g)'), '14');
    await user.clear(kcal);
    await user.type(kcal, '210');
    await user.click(screen.getByRole('button', { name: 'Speichern' }));
    expect(await screen.findByRole('heading', { name: 'Hummus' })).toBeInTheDocument();
    expect((await db.recipes.get(hummus.id))!.nutrition).toMatchObject({ kcal: 210, fat: 14, protein: 7 });
  });
});
