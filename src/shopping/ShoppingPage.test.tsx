import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { db } from '../db/db';
import { seedIfEmpty } from '../db/seed';
import { addEntry, createPlan } from '../plans/actions';

async function setup() {
  await seedIfEmpty();
  const id = await createPlan();
  const carbonara = (await db.recipes.where('title').equals('Spaghetti Carbonara').first())!;
  const pancakes = (await db.recipes.where('title').equals('Fluffige Pancakes').first())!;
  await addEntry(id, 0, 'abend', carbonara.id, 4);
  await addEntry(id, 1, 'fruehstueck', pancakes.id, 4);
  return id;
}

describe('ShoppingPage', () => {
  it('lists scaled, merged ingredients, ticks them off and keeps the ticks', async () => {
    const id = await setup();
    window.location.hash = `#/plan/${id}/einkauf`;
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    const shop = within((await screen.findByRole('heading', { name: /Einkaufen/ })).closest('section')!);
    // Carbonara for 4 instead of 2.
    expect(shop.getByRole('checkbox', { name: /400 g Spaghetti/ })).toBeInTheDocument();
    // Carbonara doubled: 2 x (3 yolks + 1 egg); pancakes as written: 2 eggs. Yolks are bought as eggs.
    expect(shop.getByRole('checkbox', { name: /^10 Eier,/ })).toHaveTextContent('Fluffige Pancakes, Spaghetti Carbonara');
    const staples = within(screen.getByRole('heading', { name: /Vorrat prüfen/ }).closest('section')!);
    expect(staples.getByRole('checkbox', { name: /Salz/ })).toBeInTheDocument();

    await user.click(shop.getByRole('checkbox', { name: /400 g Spaghetti/ }));
    const done = within((await screen.findByRole('heading', { name: /Erledigt/ })).closest('section')!);
    expect(done.getByRole('checkbox', { name: /Spaghetti/ })).toHaveAttribute('aria-checked', 'true');

    await user.type(screen.getByRole('textbox', { name: 'Eigener Eintrag' }), 'Spülmittel{Enter}');
    expect(await shop.findByRole('checkbox', { name: /Spülmittel/ })).toBeInTheDocument();

    unmount();
    render(<App />);
    const doneAgain = within((await screen.findByRole('heading', { name: /Erledigt/ })).closest('section')!);
    expect(doneAgain.getByRole('checkbox', { name: /Spaghetti/ })).toBeInTheDocument();

    await user.click(doneAgain.getByRole('button', { name: 'Alle Haken entfernen' }));
    await waitFor(() => expect(screen.queryByRole('heading', { name: /Erledigt/ })).not.toBeInTheDocument());
    expect(await screen.findByRole('checkbox', { name: /Spülmittel/ })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Spülmittel löschen' }));
    await waitFor(() => expect(screen.queryByRole('checkbox', { name: /Spülmittel/ })).not.toBeInTheDocument());
  });

  it('copies the open items as text when sharing is not available', async () => {
    const id = await setup();
    window.location.hash = `#/plan/${id}/einkauf`;
    const user = userEvent.setup();
    // After setup: user-event installs its own clipboard stub.
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true });
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Als Text kopieren' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Liste kopiert');
    const text = (writeText.mock.calls[0] as unknown as [string])[0];
    expect(text).toMatch(/^Einkaufsliste: Mein Wochenplan\n\n/);
    expect(text).toContain('- 400 g Spaghetti');
  });

  it('opens from the navigation and from the plan', async () => {
    const id = await setup();
    window.location.hash = '#/';
    const user = userEvent.setup();
    render(<App />);
    await user.click((await screen.findAllByRole('link', { name: 'Einkauf' }))[0]!);
    expect(await screen.findByRole('heading', { name: /Einkaufen/ })).toBeInTheDocument();
    expect(window.location.hash).toBe(`#/plan/${id}/einkauf`);
  });
});
