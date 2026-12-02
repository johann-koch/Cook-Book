import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { db } from '../db/db';
import { seedIfEmpty } from '../db/seed';

describe('RecipeEditor', () => {
  it('edits a recipe and shows the change', async () => {
    await seedIfEmpty();
    const oats = (await db.recipes.where('title').equals('Overnight Oats mit Beeren').first())!;
    window.location.hash = `#/rezept/${oats.id}`;
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('link', { name: /Bearbeiten/ }));
    const title = await screen.findByLabelText('Titel');
    await user.clear(title);
    await user.type(title, 'Oats Deluxe');
    await user.click(screen.getByRole('button', { name: 'Zutat 2 entfernen' }));
    await user.click(screen.getByRole('button', { name: 'Speichern' }));

    expect(await screen.findByRole('heading', { name: 'Oats Deluxe' })).toBeInTheDocument();
    const saved = await db.recipes.get(oats.id);
    expect(saved?.ingredients).toHaveLength(oats.ingredients.length - 1);
    expect(saved?.ingredients.find((i) => i.name.startsWith('Milch'))).toBeUndefined();
  });

  it('creates a recipe by hand and validates', async () => {
    await seedIfEmpty();
    window.location.hash = '#/rezept/neu';
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Speichern' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Titel fehlt.');

    await user.type(screen.getByLabelText('Titel'), 'Butterbrot');
    await user.type(screen.getByLabelText('Zutat 1'), 'Brot');
    await user.type(screen.getByLabelText('Schritt 1'), 'Brot mit Butter bestreichen.');
    await user.click(screen.getByRole('button', { name: 'Speichern' }));
    expect(await screen.findByRole('heading', { name: 'Butterbrot' })).toBeInTheDocument();
  });

  it('deletes a recipe after confirmation', async () => {
    await seedIfEmpty();
    const soup = (await db.recipes.where('title').equals('Kürbissuppe mit Ingwer').first())!;
    window.location.hash = `#/rezept/${soup.id}/bearbeiten`;
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Löschen' }));
    await user.click(screen.getByRole('button', { name: 'Wirklich löschen' }));
    expect(await screen.findByRole('heading', { name: 'Gemüseküche' })).toBeInTheDocument();
    expect(await db.recipes.get(soup.id)).toBeUndefined();
  });
});
