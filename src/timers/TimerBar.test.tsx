import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { db } from '../db/db';
import { seedIfEmpty } from '../db/seed';

describe('timers in cook mode', () => {
  it('runs several timers in parallel across steps and controls them from the popup', async () => {
    await seedIfEmpty();
    const carbonara = (await db.recipes.where('title').equals('Spaghetti Carbonara').first())!;
    window.location.hash = `#/rezept/${carbonara.id}/kochen?schritt=3`;
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText('Schritt 3 von 7')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Timer starten · 8 Min/ }));
    await user.click(screen.getByRole('button', { name: /Weiter/ }));
    expect(screen.getByText('Schritt 4 von 7')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Timer starten · 9 Min/ }));

    const bar = screen.getByRole('region', { name: 'Timer' });
    expect(within(bar).getAllByRole('button')).toHaveLength(2);
    expect(within(bar).getByRole('button', { name: /Schritt 3: 8:00|Schritt 3: 7:5\d/ })).toBeInTheDocument();

    await user.click(within(bar).getByRole('button', { name: /Schritt 3/ }));
    const sheet = await screen.findByRole('dialog', { name: 'Spaghetti Carbonara' });
    expect(within(sheet).getByText(/Guanciale in einer kalten/)).toBeInTheDocument();
    await user.click(within(sheet).getByRole('button', { name: 'Pause' }));
    expect(within(sheet).getByText('Pausiert')).toBeInTheDocument();
    await user.click(within(sheet).getByRole('button', { name: 'Fünf Minuten mehr' }));
    expect(within(sheet).getByRole('timer')).toHaveTextContent(/^1[23]:\d\d$/);
    await user.click(within(sheet).getByRole('button', { name: 'Timer beenden' }));

    expect(within(screen.getByRole('region', { name: 'Timer' })).getAllByRole('button')).toHaveLength(1);
    expect(JSON.parse(localStorage.getItem('kitchen-timers')!)).toHaveLength(1);
  });
});
