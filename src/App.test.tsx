import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';
import { db } from './db/db';
import { seedIfEmpty } from './db/seed';

describe('seed', () => {
  it('adds the starter cookbook once', async () => {
    await seedIfEmpty();
    await seedIfEmpty();
    expect(await db.cookbooks.count()).toBe(1);
    expect(await db.recipes.count()).toBe(3);
  });
});

describe('App', () => {
  it('opens a recipe from the library, scales servings and cooks step by step', async () => {
    window.location.hash = '#/';
    await seedIfEmpty();
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('link', { name: /Starter.*Starter/ }));
    await user.click(await screen.findByRole('link', { name: /Spaghetti Carbonara/ }));
    expect(await screen.findByRole('heading', { name: 'Spaghetti Carbonara' })).toBeInTheDocument();
    expect(screen.getByText('200 g')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Mehr Portionen' }));
    expect(screen.getByText('3 Portionen')).toBeInTheDocument();
    expect(screen.getByText('300 g')).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: /Kochmodus starten/ }));
    expect(await screen.findByText('Schritt 1 von 7')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Weiter/ }));
    expect(screen.getByText('Schritt 2 von 7')).toBeInTheDocument();
  });

  it('filters recipes by category', async () => {
    window.location.hash = '#/rezepte';
    await seedIfEmpty();
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByText('Overnight Oats mit Beeren')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Suppe' }));
    expect(screen.queryByText('Overnight Oats mit Beeren')).not.toBeInTheDocument();
    expect(screen.getByText('Kürbissuppe mit Ingwer')).toBeInTheDocument();
  });
});
