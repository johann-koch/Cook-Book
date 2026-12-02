import { describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { db } from '../db/db';
import { seedIfEmpty } from '../db/seed';
import { deleteRecipe } from '../db/actions';
import { packageToHtml } from '../share/html';
import { exportRecipe, importPackage, readPackage } from '../share/package';
import { addTag, allTags, deleteTag, normalizeTag, normalizeTags, sortTags, usedTags } from './tags';

const byTitle = async (t: string) => (await db.recipes.where('title').equals(t).first())!;

describe('tag helpers', () => {
  it('normalizes spelling and drops empty and duplicate tags', () => {
    expect(normalizeTag('  High   Protein ')).toBe('high protein');
    expect(normalizeTags(['Vegan', 'vegan', ' ', 'Low  Calorie'])).toEqual(['vegan', 'low calorie']);
    expect(normalizeTag('x'.repeat(50))).toHaveLength(30);
  });

  it('sorts presets first, then the rest alphabetically', () => {
    expect(sortTags(['zucchini', 'vegan', 'äpfel', 'vegetarisch'])).toEqual(['vegetarisch', 'vegan', 'äpfel', 'zucchini']);
  });
});

describe('database-wide tags', () => {
  it('knows presets and seed tags, also those in use, and keeps an own tag after its last recipe is gone', async () => {
    await seedIfEmpty();
    expect(await allTags()).toEqual(expect.arrayContaining(['auflauf', 'italienisch']));
    expect(await usedTags()).toEqual(expect.arrayContaining(['auflauf', 'österreichisch']));

    const oats = await byTitle('Overnight Oats mit Beeren');
    window.location.hash = `#/rezept/${oats.id}/bearbeiten`;
    const user = userEvent.setup();
    render(<App />);
    const group = within(await screen.findByRole('group', { name: /Stichworte/ }));
    await user.click(await group.findByRole('button', { name: 'auflauf' }));
    await user.click(group.getByRole('button', { name: 'vegetarisch' }));
    await user.type(screen.getByLabelText('Neues Stichwort'), 'Büro Frühstück{Enter}');
    await user.click(screen.getByRole('button', { name: 'Speichern' }));
    expect(await screen.findByRole('heading', { name: 'Overnight Oats mit Beeren' })).toBeInTheDocument();
    const saved = (await db.recipes.get(oats.id))!;
    expect(saved.tags).toEqual(expect.arrayContaining(['auflauf', 'büro frühstück']));
    expect(saved.tags).not.toContain('vegetarisch');

    await deleteRecipe(oats.id);
    expect(await allTags()).toContain('büro frühstück');
  });

  it('adopts unknown tags that come with a shared recipe', async () => {
    await seedIfEmpty();
    const hummus = await byTitle('Hummus');
    await db.recipes.update(hummus.id, { tags: ['party', 'vegan'] });
    const pkg = readPackage(packageToHtml(await exportRecipe(hummus.id)));
    await db.recipes.clear();
    await importPackage(pkg);
    await db.recipes.clear();
    expect(await allTags()).toContain('party');
  });
});

describe('managing tags', () => {
  it('adds a tag without a recipe and deletes only unused tags, presets too', async () => {
    await seedIfEmpty();
    expect(await addTag('  Kinder Geburtstag ')).toBe('kinder geburtstag');
    expect(await allTags()).toContain('kinder geburtstag');
    expect(await deleteTag('vegan')).toBe(false);
    expect(await allTags()).toContain('vegan');
    const vegan = await db.recipes.where('tags').equals('vegan').toArray();
    await db.recipes.bulkPut(vegan.map((r) => ({ ...r, tags: r.tags.filter((t) => t !== 'vegan') })));
    expect(await deleteTag('vegan')).toBe(true);
    expect(await deleteTag('kinder geburtstag')).toBe(true);
    expect(await deleteTag('meal prep')).toBe(false);
    expect(await allTags()).not.toContain('vegan');
    expect(await allTags()).not.toContain('kinder geburtstag');
    await addTag('vegan');
    expect(await allTags()).toContain('vegan');
  });

  it('edits the list in the recipe editor', async () => {
    await seedIfEmpty();
    const oats = await byTitle('Overnight Oats mit Beeren');
    window.location.hash = `#/rezept/${oats.id}/bearbeiten`;
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Stichworte bearbeiten' }));
    await user.type(screen.getByLabelText('Neues Stichwort'), 'Picknick{Enter}');
    const remove = await screen.findByRole('button', { name: 'Stichwort picknick löschen' });
    expect(await allTags()).toContain('picknick');
    // Used tags cannot be deleted.
    expect(screen.queryByRole('button', { name: 'Stichwort vegetarisch löschen' })).not.toBeInTheDocument();
    await user.click(remove);
    await waitFor(async () => expect(await allTags()).not.toContain('picknick'));
    await user.click(screen.getByRole('button', { name: 'Fertig' }));
    // Not chosen for the recipe: it was only added to the list.
    expect(within(screen.getByRole('group', { name: /Stichworte/ })).queryByRole('button', { name: 'picknick' })).not.toBeInTheDocument();
  });
});

describe('tag filter', () => {
  it('filters the recipe list by tag from a recipe page link', async () => {
    await seedIfEmpty();
    const hummus = await byTitle('Hummus');
    window.location.hash = `#/rezept/${hummus.id}`;
    const user = userEvent.setup();
    render(<App />);
    const tags = within(await screen.findByRole('list', { name: 'Stichworte' }));
    await user.click(tags.getByRole('link', { name: 'orientalisch' }));
    const filter = within(await screen.findByRole('group', { name: 'Stichworte' }));
    expect(filter.getByRole('button', { name: 'orientalisch' })).toHaveAttribute('aria-pressed', 'true');
    expect(await screen.findByText('Hummus')).toBeInTheDocument();
    expect(screen.queryByText('Spaghetti Carbonara')).not.toBeInTheDocument();
    await user.click(await filter.findByRole('button', { name: 'vegan' }));
    await user.click(filter.getByRole('button', { name: 'orientalisch' }));
    expect(await screen.findByText('Rote-Linsen-Dal')).toBeInTheDocument();
  });
});
