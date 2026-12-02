import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { db, type Recipe } from '../db/db';

const recipe: Omit<Recipe, 'id'> = {
  title: 'Trainingsrezept',
  cookbookIds: [],
  category: 'main',
  servings: 2,
  prepMinutes: 5,
  cookMinutes: 5,
  difficulty: 2,
  tags: [],
  ingredients: [{ name: 'Nudeln', amount: 200, unit: 'g' }],
  steps: [
    { text: 'Wasser aufsetzen.', speed: 'Wasserkocher nutzen.' },
    { text: 'Nudeln kochen.', minutes: 8, technique: 'Sprudelnd kochen.', mistake: 'Zu wenig Salz.', check: 'Bissfest.' },
  ],
  trainer: { targetMinutes: 12, skills: ['Pasta kochen'], miseEnPlace: ['Topf bereitstellen'], workflow: ['Wasser zuerst'], progression: ['Ohne Timer'] },
  createdAt: 0,
};

describe('TrainerMode', () => {
  it('briefs, coaches step by step, debriefs and remembers the focus for next time', async () => {
    const id = await db.recipes.add(recipe as Recipe);
    window.location.hash = `#/rezept/${id}`;
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('link', { name: /Kochtrainer/ }));
    expect(await screen.findByText('Kochtrainer · Vorbereitung')).toBeInTheDocument();
    expect(screen.getByText('12 Min.')).toBeInTheDocument();
    expect(screen.getByText('Pasta kochen')).toBeInTheDocument();
    const item = screen.getByRole('checkbox', { name: 'Topf bereitstellen' });
    await user.click(item);
    expect(item).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText('Wasser zuerst')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Training starten' }));
    expect(screen.getByText('Wasserkocher nutzen.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Weiter/ }));
    expect(screen.getByText('Sprudelnd kochen.')).toBeInTheDocument();
    expect(screen.getByText('Zu wenig Salz.')).toBeInTheDocument();
    expect(screen.getByText('Bissfest.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Timer starten · 8 Min/ })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Training pausieren' }));
    expect(screen.getByText(/pausiert/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Training fortsetzen' }));
    await user.click(screen.getByRole('button', { name: 'Fertig' }));

    expect(await screen.findByText('Kochtrainer · Auswertung')).toBeInTheDocument();
    expect(screen.getByText(/Zielzeit 12 Min\./)).toBeInTheDocument();
    expect(screen.getByText('Ohne Timer')).toBeInTheDocument();
    expect(screen.queryByRole('radiogroup', { name: 'Bewertung' })).not.toBeInTheDocument();
    await user.type(screen.getByRole('textbox'), 'Salz nicht vergessen');
    await user.click(screen.getByRole('button', { name: 'Speichern' }));

    expect(await screen.findByText(/Bestzeit .* 1× trainiert/)).toBeInTheDocument();
    const [session] = await db.sessions.toArray();
    expect(session).toMatchObject({ recipeId: id, note: 'Salz nicht vergessen', stepSeconds: [expect.any(Number), expect.any(Number)] });

    await user.click(screen.getByRole('link', { name: /Kochtrainer/ }));
    const focus = await screen.findByText('Dein Fokus heute');
    expect(within(focus.closest('section')!).getByText('Salz nicht vergessen')).toBeInTheDocument();
    expect(screen.getByText('1×')).toBeInTheDocument();
  });

  it('works without trainer data and offers the ingredients as checklist', async () => {
    const id = await db.recipes.add({ ...recipe, trainer: undefined } as Recipe);
    window.location.hash = `#/rezept/${id}/trainer`;
    render(<App />);
    expect(await screen.findByText(/noch keine Trainer-Tipps/)).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: '200 g Nudeln' })).toBeInTheDocument();
    expect(screen.getByText('10 Min.')).toBeInTheDocument();
  });
});
