import { describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { db } from '../db/db';
import { seedIfEmpty } from '../db/seed';
import { createPlan } from '../plans/actions';
import { getSettings, reloadSettings, updateSettings } from './settings';

const html = document.documentElement;

describe('settings storage', () => {
  it('falls back to defaults for unknown or broken values', () => {
    localStorage.setItem('settings', JSON.stringify({ theme: 'neon', accent: 'blue', ringEvery: 7, planServings: 99, tipsOpen: 'ja', customColors: ['#ABC', 'rot', '#aabbcc'] }));
    reloadSettings();
    // Old accent ids become the nearest standard color; own colors are cleaned and deduplicated.
    expect(getSettings()).toMatchObject({ theme: 'dark', accent: '#6c9ab8', ringEvery: 15, planServings: 2, tipsOpen: false, customColors: ['#aabbcc'] });
    updateSettings({ accent: 'kein Code' });
    expect(getSettings().accent).toBe('#c8553d');
    localStorage.setItem('settings', '{kaputt');
    reloadSettings();
    expect(getSettings().theme).toBe('dark');
  });

  it('uses the number of people for new plans', async () => {
    updateSettings({ planServings: 5 });
    expect((await db.plans.get(await createPlan()))!.servings).toBe(5);
  });
});

describe('SettingsPage', () => {
  it('changes theme, accent and font size at once and keeps them', async () => {
    window.location.hash = '#/einstellungen';
    const user = userEvent.setup();
    render(<App />);
    const scheme = within(await screen.findByRole('radiogroup', { name: 'Farbschema' }));
    await user.click(scheme.getByRole('radio', { name: 'Hell' }));
    expect(html.dataset).toMatchObject({ theme: 'light', mode: 'light' });
    await user.click(scheme.getByRole('radio', { name: 'Hoher Kontrast' }));
    expect(html.dataset).toMatchObject({ theme: 'contrast', mode: 'dark' });
    await user.click(screen.getByRole('radio', { name: 'Grün' }));
    expect(html.style.getPropertyValue('--c-accent')).not.toBe('');
    await user.click(screen.getByRole('radio', { name: 'Sehr groß' }));
    expect(html.style.fontSize).toBe('125%');
    expect(JSON.parse(localStorage.getItem('settings')!)).toMatchObject({ theme: 'contrast', accent: '#5fa36a', fontSize: 'xlarge' });
  });

  it('adds an own color by code, uses it and offers it for cookbooks too', async () => {
    await seedIfEmpty();
    window.location.hash = '#/einstellungen';
    const user = userEvent.setup();
    render(<App />);
    const code = await screen.findByRole('textbox', { name: 'Farbcode für Akzentfarbe' });
    await user.type(code, 'zz');
    expect(code).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('button', { name: 'Hinzufügen' })).toBeDisabled();
    await user.clear(code);
    await user.type(code, '#1E90FF{Enter}');
    const own = within(screen.getByRole('radiogroup', { name: 'Akzentfarbe: Eigene Farben' }));
    expect(own.getByRole('radio', { name: '#1e90ff' })).toHaveAttribute('aria-checked', 'true');
    expect(getSettings()).toMatchObject({ accent: '#1e90ff', customColors: ['#1e90ff'] });

    const book = (await db.cookbooks.where('title').equals('Asiatisch').first())!;
    window.location.hash = `#/kochbuch/${book.id}`;
    await user.click(await screen.findByRole('button', { name: 'Bearbeiten' }));
    await user.click(within(screen.getByRole('radiogroup', { name: 'Farbe: Eigene Farben' })).getByRole('radio', { name: '#1e90ff' }));
    await waitFor(async () => expect((await db.cookbooks.get(book.id))!.color).toBe('#1e90ff'));
    await user.click(await screen.findByRole('button', { name: '#1e90ff aus eigenen Farben entfernen' }));
    expect(getSettings().customColors).toEqual([]);
  });

  it('picks an alarm tone, the repeat interval and the people for new plans', async () => {
    window.location.hash = '#/einstellungen';
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('radio', { name: 'Glocke' }));
    expect(screen.getByRole('radio', { name: 'Glocke' })).toHaveAttribute('aria-checked', 'true');
    await user.click(screen.getByRole('radio', { name: '60 s' }));
    await user.click(screen.getByRole('button', { name: 'Mehr Personen' }));
    expect(getSettings()).toMatchObject({ tone: 'bell', ringEvery: 60, planServings: 3 });
  });

  it('opens tips in the recipe when "Tipps immer aufgeklappt" is on', async () => {
    await seedIfEmpty();
    const soup = (await db.recipes.where('title').equals('Kürbissuppe mit Ingwer').first())!;
    window.location.hash = '#/einstellungen';
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('switch', { name: /Tipps immer aufgeklappt/ }));
    expect(getSettings().tipsOpen).toBe(true);
    window.location.hash = `#/rezept/${soup.id}`;
    await screen.findByRole('heading', { name: 'Kürbissuppe mit Ingwer' });
    const tips = document.querySelectorAll('details.group');
    expect(tips.length).toBeGreaterThan(0);
    expect([...tips].every((d) => (d as HTMLDetailsElement).open)).toBe(true);
  });
});
