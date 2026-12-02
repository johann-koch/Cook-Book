import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { db } from '../db/db';
import { seedIfEmpty } from '../db/seed';
import { packageToHtml } from './html';
import { exportBackup, exportCookbook, exportRecipe } from './package';

async function emptyDevice() {
  await Promise.all([db.cookbooks.clear(), db.recipes.clear(), db.plans.clear(), db.planEntries.clear(), db.shopping.clear(), db.sessions.clear()]);
}
const fileOf = (html: string, name = 'Kochbuch - Test.html') => new File([html], name, { type: 'text/html' });
const fileInput = () => document.querySelector('input[type=file]') as HTMLInputElement;

describe('FileImportPage', () => {
  it('imports a friend’s cookbook after a preview, and does not duplicate on a second import', async () => {
    await seedIfEmpty();
    const italian = (await db.cookbooks.where('title').equals('Italienisch').first())!;
    const file = fileOf(packageToHtml(await exportCookbook(italian.id)));
    await emptyDevice();

    window.location.hash = '#/datei';
    const user = userEvent.setup();
    render(<App />);
    await user.upload(fileInput(), file);
    const preview = within(await screen.findByRole('region', { name: 'Vorschau' }));
    expect(preview.getByText(/Kochbuch „Italienisch“/)).toHaveTextContent('neu');
    await user.click(preview.getByRole('button', { name: 'Importieren' }));
    const done = within(await screen.findByRole('region', { name: 'Ergebnis' }));
    expect(done.getByText(/6 neue Rezepte/)).toBeInTheDocument();
    expect(await db.recipes.count()).toBe(6);

    await user.upload(fileInput(), file);
    expect(await screen.findByText(/6 davon hast du schon/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Importieren' }));
    expect(await screen.findByText(/0 neue Rezepte, 6 waren schon da/)).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Kochbuch öffnen' }));
    expect(await screen.findByRole('heading', { name: 'Italienisch' })).toBeInTheDocument();
  });

  it('puts a single recipe into "Von Freunden" by default', async () => {
    await seedIfEmpty();
    const hummus = (await db.recipes.where('title').equals('Hummus').first())!;
    const file = fileOf(packageToHtml(await exportRecipe(hummus.id)));
    await emptyDevice();

    window.location.hash = '#/datei';
    const user = userEvent.setup();
    render(<App />);
    await user.upload(fileInput(), file);
    await user.click(await screen.findByRole('button', { name: 'Importieren' }));
    await user.click(await screen.findByRole('link', { name: 'Rezept öffnen' }));
    expect(await screen.findByRole('heading', { name: 'Hummus' })).toBeInTheDocument();
    const recipe = (await db.recipes.where('title').equals('Hummus').first())!;
    expect((await db.cookbooks.get(recipe.cookbookIds[0]!))!.title).toBe('Von Freunden');
  });

  it('asks before a backup replaces everything', async () => {
    await seedIfEmpty();
    const file = fileOf(packageToHtml(await exportBackup()), 'Sicherung - Sicherung 2026-12-02.html');
    await db.recipes.add({ title: 'Nur hier', steps: [{ text: 'x' }], ingredients: [], tags: [] } as never);

    window.location.hash = '#/datei';
    const user = userEvent.setup();
    render(<App />);
    await user.upload(fileInput(), file);
    await user.click(await screen.findByRole('radio', { name: /Alles ersetzen/ }));
    await user.click(screen.getByRole('button', { name: 'Sicherung einspielen' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Wirklich alles');
    expect(await db.recipes.where('title').equals('Nur hier').count()).toBe(1);
    await user.click(screen.getByRole('button', { name: 'Ja, alles ersetzen' }));
    expect(await screen.findByRole('region', { name: 'Ergebnis' })).toBeInTheDocument();
    expect(await db.recipes.where('title').equals('Nur hier').count()).toBe(0);
  });

  it('explains files that are not from the app', async () => {
    window.location.hash = '#/datei';
    const user = userEvent.setup();
    render(<App />);
    await user.upload(fileInput(), fileOf('<html>Urlaubsfotos</html>', 'urlaub.html'));
    expect(await screen.findByRole('alert')).toHaveTextContent('keine Kochbuch-Datei');
  });
});

describe('ShareButton', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('opens the share sheet with an .html file where the device can share files', async () => {
    await seedIfEmpty();
    const share = vi.fn((_data: ShareData) => Promise.resolve());
    Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true });
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    const hummus = (await db.recipes.where('title').equals('Hummus').first())!;
    window.location.hash = `#/rezept/${hummus.id}`;
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Teilen' }));
    await vi.waitFor(() => expect(share).toHaveBeenCalled());
    const file = share.mock.calls[0]![0].files![0]!;
    expect(file.name).toBe('Rezept - Hummus.html');
    expect(await file.text()).toContain('id="kochbuch-data"');
    Reflect.deleteProperty(navigator, 'canShare');
    Reflect.deleteProperty(navigator, 'share');
  });

  it('downloads the file and says so where sharing files is not possible', async () => {
    await seedIfEmpty();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:x'), revokeObjectURL: vi.fn() }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const italian = (await db.cookbooks.where('title').equals('Italienisch').first())!;
    window.location.hash = `#/kochbuch/${italian.id}`;
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Kochbuch teilen' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Datei gespeichert');
    expect(click).toHaveBeenCalled();
    click.mockRestore();
  });
});
