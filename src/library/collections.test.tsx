import { describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Dexie from 'dexie';
import { App } from '../App';
import { db } from '../db/db';
import { seedIfEmpty } from '../db/seed';
import { deleteCookbook, setInCookbook } from '../db/actions';
import { packageToHtml } from '../share/html';
import { exportBackup, importPackage, readPackage } from '../share/package';

const byTitle = async (t: string) => (await db.recipes.where('title').equals(t).first())!;
const book = async (t: string) => (await db.cookbooks.where('title').equals(t).first())!;

describe('recipes in several cookbooks', () => {
  it('adds and removes a recipe without touching its other cookbooks', async () => {
    await seedIfEmpty();
    const hummus = await byTitle('Hummus');
    const italian = await book('Italienisch');
    const before = hummus.cookbookIds;
    await setInCookbook(hummus.id, italian.id, true);
    await setInCookbook(hummus.id, italian.id, true);
    expect((await byTitle('Hummus')).cookbookIds).toEqual([...before, italian.id]);
    expect(await db.recipes.where('cookbookIds').equals(italian.id).count()).toBe(7);
    await setInCookbook(hummus.id, italian.id, false);
    expect((await byTitle('Hummus')).cookbookIds).toEqual(before);
  });

  it('deleting a cookbook with recipes keeps those that are also in another one', async () => {
    await seedIfEmpty();
    const italian = await book('Italienisch');
    const veggie = await book('Gemüseküche');
    const carbonara = await byTitle('Spaghetti Carbonara');
    await setInCookbook(carbonara.id, veggie.id, true);
    await deleteCookbook(italian.id, true);
    expect((await byTitle('Spaghetti Carbonara')).cookbookIds).toEqual([veggie.id]);
    expect(await db.recipes.where('title').equals('Risotto').count()).toBe(0);
  });

  it('keeps every membership through a backup', async () => {
    await seedIfEmpty();
    const veggie = await book('Gemüseküche');
    await setInCookbook((await byTitle('Spaghetti Carbonara')).id, veggie.id, true);
    const backup = readPackage(packageToHtml(await exportBackup()));
    await importPackage(backup, { replace: true });
    const titles = await Promise.all((await byTitle('Spaghetti Carbonara')).cookbookIds.map(async (id) => (await db.cookbooks.get(id))!.title));
    expect(titles.sort()).toEqual(['Gemüseküche', 'Italienisch']);
  });
});

describe('library like an album collection', () => {
  it('creates a cookbook, names it and fills it from all recipes', async () => {
    await seedIfEmpty();
    window.location.hash = '#/bibliothek';
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Neues Kochbuch' }));
    const name = await screen.findByRole('textbox', { name: 'Name' });
    await user.clear(name);
    await user.type(name, 'Party');
    await user.keyboard('{Escape}');
    expect(await screen.findByRole('heading', { name: 'Party' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Rezepte hinzufügen' }));
    const sheet = within(await screen.findByRole('dialog'));
    const hummus = await sheet.findByRole('button', { name: /Hummus/ });
    await user.click(hummus);
    await waitFor(() => expect(hummus).toHaveAttribute('aria-pressed', 'true'));
    await user.click(sheet.getByRole('button', { name: 'Fertig' }));
    expect(await screen.findByRole('link', { name: /Hummus/ })).toBeInTheDocument();
    const party = await book('Party');
    expect((await byTitle('Hummus')).cookbookIds).toContain(party.id);
  });

  it('adds a recipe to cookbooks and favorites from the recipe page', async () => {
    await seedIfEmpty();
    const hummus = await byTitle('Hummus');
    window.location.hash = `#/rezept/${hummus.id}`;
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Zu Kochbuch hinzufügen' }));
    const sheet = within(await screen.findByRole('dialog'));
    await user.click(await sheet.findByRole('checkbox', { name: 'Italienisch' }));
    await user.click(sheet.getByRole('checkbox', { name: 'Favoriten' }));
    await user.type(sheet.getByRole('textbox', { name: 'Name des neuen Kochbuchs' }), 'Dips{Enter}');
    expect(await sheet.findByRole('checkbox', { name: 'Dips' })).toHaveAttribute('aria-checked', 'true');
    await waitFor(async () => expect((await byTitle('Hummus')).favorite).toBe(true));
    const ids = (await byTitle('Hummus')).cookbookIds;
    expect(ids).toContain((await book('Italienisch')).id);
    expect(ids).toContain((await book('Dips')).id);
    await user.click(sheet.getByRole('button', { name: 'Fertig' }));
    expect(await screen.findByRole('link', { name: 'Dips' })).toBeInTheDocument();
  });

  it('shows favorites as their own cookbook', async () => {
    await seedIfEmpty();
    window.location.hash = '#/bibliothek';
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('link', { name: /^Favoriten/ }));
    expect(await screen.findByText(/Noch keine Favoriten/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Rezepte hinzufügen' }));
    await user.click(await within(await screen.findByRole('dialog')).findByRole('button', { name: /Minestrone/ }));
    await user.click(screen.getByRole('button', { name: 'Fertig' }));
    expect(await screen.findByRole('heading', { name: 'Suppe' })).toBeInTheDocument();
    expect((await byTitle('Minestrone')).favorite).toBe(true);
  });
});

describe('database version 4', () => {
  it('turns the single cookbook of a recipe into a list', async () => {
    db.close();
    await Dexie.delete('cookbook-db');
    const old = new Dexie('cookbook-db');
    old.version(3).stores({
      cookbooks: '++id, title, createdAt',
      recipes: '++id, cookbookId, category, title, *tags, createdAt',
      plans: '++id, name, createdAt',
      planEntries: '++id, planId, recipeId, [planId+day+meal]',
      shopping: '++id, planId, [planId+key]',
      sessions: '++id, recipeId, startedAt',
      meta: 'key',
    });
    await old.table('recipes').bulkAdd([
      { title: 'A', cookbookId: 3, tags: [], category: 'main', createdAt: 0 },
      { title: 'B', tags: [], category: 'main', createdAt: 0 },
    ]);
    old.close();
    await db.open();
    const [a, b] = await db.recipes.orderBy('title').toArray();
    expect(a).toMatchObject({ cookbookIds: [3] });
    expect(a).not.toHaveProperty('cookbookId');
    expect(b!.cookbookIds).toEqual([]);
    expect(await db.recipes.where('cookbookIds').equals(3).count()).toBe(1);
  });
});

describe('new cookbook name', () => {
  it('is selected, so typing replaces the placeholder', async () => {
    await seedIfEmpty();
    window.location.hash = '#/bibliothek';
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Neues Kochbuch' }));
    const name = await screen.findByRole('textbox', { name: 'Name' });
    await waitFor(() => expect(name).toHaveFocus());
    await user.keyboard('Grillen{Escape}');
    expect(await screen.findByRole('heading', { name: 'Grillen' })).toBeInTheDocument();
  });
});
