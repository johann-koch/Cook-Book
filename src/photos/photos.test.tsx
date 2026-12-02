import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { MEALS, db } from '../db/db';
import { seedIfEmpty } from '../db/seed';
import { deleteCookbook, deleteRecipe } from '../db/actions';
import { packageToHtml } from '../share/html';
import { exportBackup, exportPlan, exportRecipe, importPackage, readPackage } from '../share/package';
import { addEntry, createPlan } from '../plans/actions';
import { fitSize, fromDataUrl, photoBytes, removePhoto, savePhoto, squareCrop, toDataUrl, type PhotoData } from './photos';

// jsdom has no canvas: the shrinking itself is checked in the browser test (tests/e2e).
vi.mock('./photos', async (original) => ({
  ...(await original<typeof import('./photos')>()),
  compressPhoto: vi.fn(async (): Promise<PhotoData> => sample()),
}));

function sample(seed = 1): PhotoData {
  return { type: 'image/webp', full: new Uint8Array([seed, 2, 3, 4, 5, 6]).buffer, thumb: new Uint8Array([seed, 9]).buffer };
}
const byTitle = async (t: string) => (await db.recipes.where('title').equals(t).first())!;
const bytes = (b: ArrayBuffer) => [...new Uint8Array(b)];

describe('photo sizes', () => {
  it('fits the longer side and never enlarges', () => {
    expect(fitSize(4032, 3024, 1280)).toEqual({ width: 1280, height: 960 });
    expect(fitSize(3024, 4032, 1280)).toEqual({ width: 960, height: 1280 });
    expect(fitSize(800, 600, 1280)).toEqual({ width: 800, height: 600 });
    expect(fitSize(10000, 1, 1280)).toEqual({ width: 1280, height: 1 });
  });

  it('crops the centered square', () => {
    expect(squareCrop(400, 300)).toEqual({ sx: 50, sy: 0, size: 300 });
    expect(squareCrop(300, 400)).toEqual({ sx: 0, sy: 50, size: 300 });
  });

  it('turns bytes into a data URL and back, and rejects anything else', () => {
    const buffer = new Uint8Array([0, 255, 128, 7]).buffer;
    const url = toDataUrl('image/jpeg', buffer);
    expect(url.startsWith('data:image/jpeg;base64,')).toBe(true);
    const back = fromDataUrl(url)!;
    expect(back.type).toBe('image/jpeg');
    expect(bytes(back.buffer)).toEqual([0, 255, 128, 7]);
    expect(fromDataUrl('https://example.com/x.jpg')).toBeUndefined();
    expect(fromDataUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBeUndefined();
    expect(fromDataUrl(`data:image/png;base64,${'A'.repeat(2_000_001)}`)).toBeUndefined();
    expect(fromDataUrl(42)).toBeUndefined();
  });
});

describe('stored photos', () => {
  it('saves, counts and removes a photo with its stamp', async () => {
    await seedIfEmpty();
    const hummus = await byTitle('Hummus');
    await savePhoto(hummus.id, sample());
    expect((await byTitle('Hummus')).photo).toBeGreaterThan(0);
    expect(await photoBytes()).toEqual({ count: 1, bytes: 8 });
    await removePhoto(hummus.id);
    expect((await byTitle('Hummus')).photo).toBeUndefined();
    expect(await photoBytes()).toEqual({ count: 0, bytes: 0 });
  });

  it('deletes the photo together with its recipe or cookbook', async () => {
    await seedIfEmpty();
    const hummus = await byTitle('Hummus');
    const carbonara = await byTitle('Spaghetti Carbonara');
    await savePhoto(hummus.id, sample());
    await savePhoto(carbonara.id, sample(2));
    await deleteRecipe(hummus.id);
    expect(await db.photos.get(hummus.id)).toBeUndefined();
    const italian = (await db.cookbooks.where('title').equals('Italienisch').first())!;
    await deleteCookbook(italian.id, true);
    expect(await db.photos.count()).toBe(0);
  });

  it('keeps photos through a backup and a shared recipe, but not in a shopping list', async () => {
    await seedIfEmpty();
    const hummus = await byTitle('Hummus');
    await savePhoto(hummus.id, sample(7));

    const shared = readPackage(packageToHtml(await exportRecipe(hummus.id)));
    expect(shared.recipes[0]!.photo).toMatch(/^data:image\/webp;base64,/);
    expect(packageToHtml(await exportRecipe(hummus.id))).toContain('<img src="data:image/webp;base64,');

    const plan = await createPlan();
    await addEntry(plan, 0, MEALS[MEALS.length - 1]!, hummus.id, 2);
    const shopping = await exportPlan(plan, 'shopping');
    expect(shopping.recipes[0]!.photo).toBeUndefined();
    expect(packageToHtml(shopping)).not.toContain('data:image');

    const backup = readPackage(packageToHtml(await exportBackup()));
    await importPackage(backup, { replace: true });
    const restored = await byTitle('Hummus');
    expect(restored.photo).toBeGreaterThan(0);
    const photo = (await db.photos.get(restored.id))!;
    expect(bytes(photo.full)).toEqual([7, 2, 3, 4, 5, 6]);
    expect(bytes(photo.thumb)).toEqual([7, 9]);
  });

  it('gives a photo from a shared file to a known recipe without one', async () => {
    await seedIfEmpty();
    const hummus = await byTitle('Hummus');
    await savePhoto(hummus.id, sample(3));
    const shared = readPackage(packageToHtml(await exportRecipe(hummus.id)));
    await removePhoto(hummus.id);
    await importPackage(shared);
    expect(await db.recipes.where('title').equals('Hummus').count()).toBe(1);
    expect(bytes((await db.photos.get(hummus.id))!.thumb)).toEqual([3, 9]);
  });
});

describe('photo on the recipe page', () => {
  beforeEach(() => {
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:photo'), revokeObjectURL: vi.fn() }));
  });
  afterEach(() => vi.unstubAllGlobals());

  it('adds, shows and removes a photo', async () => {
    await seedIfEmpty();
    const hummus = await byTitle('Hummus');
    window.location.hash = `#/rezept/${hummus.id}`;
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('button', { name: /Foto hinzufügen/ });
    const input = screen.getByTestId('photo-input') as HTMLInputElement;
    await user.upload(input, new File(['x'], 'hummus.jpg', { type: 'image/jpeg' }));

    expect(await screen.findByRole('img', { name: 'Hummus' })).toHaveAttribute('src', 'blob:photo');
    expect(await db.photos.get(hummus.id)).toBeDefined();

    await user.click(screen.getByRole('button', { name: 'Foto entfernen' }));
    await waitFor(() => expect(screen.queryByRole('img', { name: 'Hummus' })).not.toBeInTheDocument());
    expect(await db.photos.get(hummus.id)).toBeUndefined();
    expect(screen.getByRole('button', { name: /Foto hinzufügen/ })).toBeInTheDocument();
  });
});
