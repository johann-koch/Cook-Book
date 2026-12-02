import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { db } from '../db/db';
import { seedIfEmpty } from '../db/seed';
import { addEntry, createPlan } from '../plans/actions';

async function open(title: string) {
  await seedIfEmpty();
  const book = (await db.cookbooks.where('title').equals(title).first())!;
  window.location.hash = `#/kochbuch/${book.id}`;
  const user = userEvent.setup();
  render(<App />);
  await user.click(await screen.findByRole('button', { name: 'Bearbeiten' }));
  return { book, user };
}

describe('CookbookSettings', () => {
  it('renames, describes and recolors a cookbook', async () => {
    const { book, user } = await open('Asiatisch');
    const name = screen.getByRole('textbox', { name: 'Name' });
    await user.clear(name);
    await user.type(name, 'Asien');
    await user.type(screen.getByRole('textbox', { name: 'Autor oder Quelle' }), 'Mai');
    await user.click(screen.getByRole('radio', { name: 'Lila' }));
    await user.keyboard('{Escape}');
    expect(await screen.findByRole('heading', { name: 'Asien' })).toBeInTheDocument();
    expect(await db.cookbooks.get(book.id)).toMatchObject({ title: 'Asien', author: 'Mai', color: '#9b7bc9' });
  });

  it('deletes a cookbook but keeps its recipes', async () => {
    const { book, user } = await open('Backen & Süßes');
    await user.click(screen.getByRole('button', { name: /Rezepte behalten/ }));
    await user.click(screen.getByRole('button', { name: 'Wirklich löschen' }));
    expect(await screen.findByRole('heading', { name: 'Bibliothek' })).toBeInTheDocument();
    expect(await db.cookbooks.get(book.id)).toBeUndefined();
    expect((await db.recipes.where('title').equals('Bananenbrot').first())!.cookbookId).toBeUndefined();
  });

  it('deletes a cookbook with its recipes and removes them from plans', async () => {
    await seedIfEmpty();
    const plan = await createPlan();
    const brownies = (await db.recipes.where('title').equals('Saftige Brownies').first())!;
    await addEntry(plan, 0, 'abend', brownies.id, 2);
    const { user } = await open('Backen & Süßes');
    await user.click(screen.getByRole('button', { name: 'Kochbuch mit allen 2 Rezepten löschen' }));
    await user.click(screen.getByRole('button', { name: 'Wirklich 2 Rezepte löschen' }));
    await waitFor(async () => expect(await db.recipes.where('title').equals('Saftige Brownies').count()).toBe(0));
    expect(await db.planEntries.count()).toBe(0);
  });
});
