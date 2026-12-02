import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { App } from '../App';
import { db } from '../db/db';
import { seedIfEmpty } from '../db/seed';

describe('Library and cookbook', () => {
  it('lists cookbooks alphabetically and recipes in chapters by course', async () => {
    await seedIfEmpty();
    window.location.hash = '#/bibliothek';
    const { unmount } = render(<App />);
    const books = within((await screen.findByRole('heading', { name: 'Kochbücher' })).closest('section')!);
    await books.findByRole('link', { name: /^Italienisch/ });
    const titles = books.getAllByRole('link').map((a) => a.textContent);
    const order = ['Asiatisch', 'Backen & Süßes', 'Deutsche Klassiker', 'Frühstück & Brunch', 'Gemüseküche', 'Italienisch'];
    // Favorites always come first, like "liked songs".
    expect(titles[0]).toMatch(/^Favoriten/);
    expect(order.map((t) => titles.findIndex((x) => x?.startsWith(t)))).toEqual([1, 2, 3, 4, 5, 6]);
    unmount();

    const italian = (await db.cookbooks.where('title').equals('Italienisch').first())!;
    window.location.hash = `#/kochbuch/${italian.id}`;
    render(<App />);
    await screen.findByRole('heading', { name: 'Italienisch' });
    const chapters = (await screen.findAllByRole('heading', { level: 2 })).map((h) => h.textContent);
    expect(chapters).toEqual(['Vorspeise', 'Suppe', 'Salat', 'Hauptgericht', 'Dessert']);
    const mains = within(screen.getByRole('heading', { name: 'Hauptgericht' }).closest('section')!);
    expect(mains.getAllByRole('link').map((a) => a.textContent?.match(/Risotto|Spaghetti/)?.[0])).toEqual(['Risotto', 'Spaghetti']);
  });
});
