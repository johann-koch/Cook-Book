import { describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { DAY_LONG, db } from '../db/db';
import { seedIfEmpty } from '../db/seed';
import { setFavorite, setPinned } from '../db/actions';
import { addEntry, createPlan } from '../plans/actions';
import { rememberPlan, upcomingDays, weekday } from '../plans/current';
import { packageToHtml } from '../share/html';
import { exportBackup, exportCookbook, importPackage, readPackage } from '../share/package';

const byTitle = async (t: string) => (await db.recipes.where('title').equals(t).first())!;
const book = async (t: string) => (await db.cookbooks.where('title').equals(t).first())!;

describe('upcomingDays', () => {
  it('starts with today and wraps into next week', () => {
    expect(upcomingDays([0, 2, 4], 2)).toEqual([2, 4, 0]);
    expect(upcomingDays([0, 4], 5)).toEqual([0, 4]);
    expect(upcomingDays([1, 6], 6)).toEqual([6, 1]);
  });
});

describe('StartPage', () => {
  it('shows today of the current plan first, with a button to start cooking', async () => {
    await seedIfEmpty();
    const today = weekday();
    const tomorrow = (today + 1) % 7;
    const other = await createPlan();
    const plan = await createPlan();
    await db.plans.update(plan, { name: 'Diese Woche' });
    await addEntry(plan, today, 'abend', (await byTitle('Minestrone')).id, 3);
    await addEntry(plan, tomorrow, 'mittag', (await byTitle('Hummus')).id, 2);
    rememberPlan(plan);

    window.location.hash = '#/';
    const user = userEvent.setup();
    render(<App />);
    const week = within(await screen.findByRole('region', { name: 'Diese Woche' }));
    expect(week.getByRole('heading', { name: `Heute, ${DAY_LONG[today]}` })).toBeInTheDocument();
    expect(week.getByRole('heading', { name: DAY_LONG[tomorrow] })).toBeInTheDocument();
    expect(week.getByRole('link', { name: 'Hummus' })).toBeInTheDocument();
    await user.click(week.getByRole('link', { name: 'Kochen' }));
    expect(window.location.hash).toBe(`#/rezept/${(await byTitle('Minestrone')).id}/kochen?portionen=3`);
    expect(other).not.toBe(plan);
  });

  it('says so on a day without cooking, and offers a plan when there is none', async () => {
    await seedIfEmpty();
    window.location.hash = '#/';
    render(<App />);
    expect(await screen.findByRole('button', { name: 'Neuer Wochenplan' })).toBeInTheDocument();
    const plan = await createPlan();
    await db.plans.update(plan, { days: [(weekday() + 2) % 7] });
    expect(await screen.findByText('Heute ist kein Kochtag in diesem Plan.')).toBeInTheDocument();
  });

  it('shows pinned cookbooks but no favorites', async () => {
    await seedIfEmpty();
    const hummus = await byTitle('Hummus');
    const italian = await book('Italienisch');
    window.location.hash = `#/rezept/${hummus.id}`;
    const user = userEvent.setup();
    render(<App />);
    const heart = await screen.findByRole('button', { name: 'Favorit' });
    await user.click(heart);
    await waitFor(() => expect(heart).toHaveAttribute('aria-pressed', 'true'));

    window.location.hash = `#/kochbuch/${italian.id}`;
    await user.click(await screen.findByRole('button', { name: 'Auf Startseite anpinnen' }));
    expect(await screen.findByText('Angepinnt')).toBeInTheDocument();

    window.location.hash = '#/';
    const pinned = within(await screen.findByRole('region', { name: 'Angepinnte Kochbücher' }));
    expect(await pinned.findByRole('link', { name: /Italienisch/ })).toBeInTheDocument();
    // Favorites live in their own cookbook in the library, not on the start page.
    expect(screen.queryByRole('region', { name: 'Favoriten' })).not.toBeInTheDocument();
    expect(screen.queryByText('Hummus')).not.toBeInTheDocument();

    window.location.hash = '#/rezepte';
    await user.click(await screen.findByRole('button', { name: 'Favoriten' }));
    expect(await screen.findByText('Hummus')).toBeInTheDocument();
    expect(screen.queryByText('Minestrone')).not.toBeInTheDocument();
  });
});

describe('favorites and pins in files', () => {
  it('come back with a backup but are not sent to friends', async () => {
    await seedIfEmpty();
    const italian = await book('Italienisch');
    await setFavorite((await byTitle('Spaghetti Carbonara')).id, true);
    await setPinned(italian.id, true);

    const shared = readPackage(packageToHtml(await exportCookbook(italian.id)));
    expect(shared.recipes.some((r) => r.favorite)).toBe(false);
    expect(shared.cookbooks[0]!.pinned).toBeUndefined();

    const backup = readPackage(packageToHtml(await exportBackup()));
    await importPackage(backup, { replace: true });
    expect((await byTitle('Spaghetti Carbonara')).favorite).toBe(true);
    expect((await book('Italienisch')).pinned).toBe(true);
  });

  it('keeps a favorite when the recipe is edited', async () => {
    await seedIfEmpty();
    const hummus = await byTitle('Hummus');
    await setFavorite(hummus.id, true);
    window.location.hash = `#/rezept/${hummus.id}/bearbeiten`;
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Speichern' }));
    await screen.findByRole('heading', { name: 'Hummus' });
    expect((await db.recipes.get(hummus.id))!.favorite).toBe(true);
  });
});
