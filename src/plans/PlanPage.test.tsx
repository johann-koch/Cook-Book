import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { db } from '../db/db';
import { seedIfEmpty } from '../db/seed';
import { addEntry, createPlan, duplicatePlan, moveEntryUp, removeEntry } from './actions';

// jsdom has no layout: both the narrow (tabs) and the wide (columns) view are in the DOM.
// Tests work inside the narrow view.
const narrow = () => within(document.querySelector('[data-view=narrow]') as HTMLElement);

describe('plan actions', () => {
  it('keeps order consistent after removing and adding', async () => {
    const plan = await createPlan();
    const a = await addEntry(plan, 0, 'abend', 1, 2);
    const b = await addEntry(plan, 0, 'abend', 2, 2);
    await removeEntry(a);
    const c = await addEntry(plan, 0, 'abend', 3, 2);
    await moveEntryUp((await db.planEntries.get(c))!);
    const order = (await db.planEntries.where('planId').equals(plan).sortBy('order')).map((e) => e.id);
    expect(order).toEqual([c, b]);
  });

  it('duplicates a plan with its entries', async () => {
    const plan = await createPlan();
    await addEntry(plan, 1, 'mittag', 1, 2);
    const copy = await duplicatePlan(plan);
    expect((await db.plans.get(copy))?.name).toMatch(/Kopie/);
    expect(await db.planEntries.where('planId').equals(copy).count()).toBe(1);
  });
});

describe('PlanPage', () => {
  it('creates a plan from the library, adds two recipes to one meal and removes one', async () => {
    window.location.hash = '#/';
    await seedIfEmpty();
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Neuer Wochenplan' }));
    expect(await screen.findByRole('heading', { name: 'Mein Wochenplan' })).toBeInTheDocument();

    await user.click(narrow().getByRole('tab', { name: 'Mittwoch' }));
    await user.click(narrow().getByRole('button', { name: 'Rezept zu Mittwoch Abend hinzufügen' }));
    const picker = await screen.findByRole('dialog', { name: 'Mittwoch, Abend' });
    await user.click(within(picker).getByRole('button', { name: /Kürbissuppe/ }));
    await user.click(narrow().getByRole('button', { name: 'Rezept zu Mittwoch Abend hinzufügen' }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: /Carbonara/ }));

    const day = narrow().getByRole('region', { name: 'Mittwoch' });
    expect(await within(day).findByText('Spaghetti Carbonara')).toBeInTheDocument();
    expect(within(day).getByText('Kürbissuppe mit Ingwer')).toBeInTheDocument();
    expect(await screen.findByText(/2 Rezepte/)).toBeInTheDocument();

    await user.click(within(day).getByRole('button', { name: 'Kürbissuppe mit Ingwer bearbeiten' }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Aus dem Plan entfernen' }));
    expect(await screen.findByText(/1 Rezepte/)).toBeInTheDocument();
  });

  it('fills a plan automatically and reports missing categories', async () => {
    await seedIfEmpty();
    await db.recipes.where('category').equals('salad').delete();
    const id = await createPlan();
    window.location.hash = `#/plan/${id}`;
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Automatisch füllen' }));
    const dialog = await screen.findByRole('dialog', { name: 'Automatisch füllen' });
    await user.selectOptions(within(dialog).getByLabelText('Gang zu Abend hinzufügen'), 'Salat');
    await user.click(within(dialog).getByRole('button', { name: 'Leere Mahlzeiten füllen' }));

    expect(await screen.findByRole('dialog', { name: 'Plan erstellt' })).toHaveTextContent('„Salat“');
    // 7 days x 3 meals, one recipe each (salad missing).
    expect(await db.planEntries.where('planId').equals(id).count()).toBe(21);
  });

  it('adds a recipe to a plan from the recipe page', async () => {
    await seedIfEmpty();
    await createPlan();
    const oats = (await db.recipes.where('title').equals('Overnight Oats mit Beeren').first())!;
    window.location.hash = `#/rezept/${oats.id}`;
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: /Zum Wochenplan/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Zum Wochenplan hinzufügen' });
    await user.click(within(dialog).getByRole('radio', { name: 'Freitag' }));
    expect(within(dialog).getByRole('radio', { name: 'Frühstück' })).toHaveAttribute('aria-checked', 'true');
    await user.click(within(dialog).getByRole('button', { name: 'Hinzufügen' }));
    expect(await screen.findByText(/steht am Freitag \(Frühstück\)/)).toBeInTheDocument();
    const entry = await db.planEntries.toCollection().first();
    expect(entry).toMatchObject({ day: 4, meal: 'fruehstueck', recipeId: oats.id, servings: 2 });
  });

  it('lets you pick individual cooking days', async () => {
    const id = await createPlan();
    window.location.hash = `#/plan/${id}`;
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: /Einstellungen/ }));
    const days = within(await screen.findByRole('group', { name: 'Kochtage' }));
    for (const d of ['Mittwoch', 'Donnerstag', 'Samstag', 'Sonntag']) await user.click(days.getByRole('button', { name: d }));
    expect(days.getByRole('button', { name: 'Freitag' })).toHaveAttribute('aria-pressed', 'true');
    await user.keyboard('{Escape}');

    expect(await screen.findByText(/Mo, Di, Fr ·/)).toBeInTheDocument();
    expect(narrow().getAllByRole('tab').map((t) => t.getAttribute('aria-label'))).toEqual(['Montag', 'Dienstag', 'Freitag']);
    expect((await db.plans.get(id))!.days).toEqual([0, 1, 4]);
  });
});
