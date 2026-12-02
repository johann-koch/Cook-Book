import { describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { seedIfEmpty } from '../db/seed';

describe('ingredient search', () => {
  it('lists the recipes that use every chosen ingredient', async () => {
    await seedIfEmpty();
    window.location.hash = '#/rezepte';
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Nach Zutaten suchen' }));
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(within(dialog.getByRole('group', { name: 'Gruppen' })).getByRole('button', { name: /^Nudeln/ }));
    await user.type(dialog.getByLabelText('Zutat suchen'), 'pecor');
    await user.click(await dialog.findByRole('button', { name: /^Pecorino/ }));
    await user.click(dialog.getByRole('button', { name: '1 Rezept anzeigen' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Zutaten (2)' })).toBeInTheDocument();
    expect(await screen.findByText('Spaghetti Carbonara')).toBeInTheDocument();
    expect(screen.queryByText('Hummus')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Pecorino aus der Zutatensuche entfernen' }));
    await user.click(screen.getByRole('button', { name: 'Nudeln aus der Zutatensuche entfernen' }));
    expect(await screen.findByText('Hummus')).toBeInTheDocument();
  });
});
