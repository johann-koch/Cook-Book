import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { db } from '../db/db';
import { seedIfEmpty } from '../db/seed';
import { importPrompt } from './prompt';
import { knownIngredientNames } from '../ingredients/known';
import { allTags } from '../tags/tags';

const answer = `Klar, hier ist das Rezept:
\`\`\`json
{"titel":"Pfannkuchen","kategorie":"Dessert","portionen":4,"schwierigkeit":1,"zutaten":[{"menge":250,"einheit":"g","name":"Mehl"}],"schritte":[{"text":"Teig rühren."},{"text":"Ausbacken.","minuten":3}]}
\`\`\``;

describe('ImportPage', () => {
  it('copies the prompt, recognizes the answer and saves into a new cookbook', async () => {
    window.location.hash = '#/neu';
    await seedIfEmpty();
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');
    vi.stubGlobal('isSecureContext', true);
    render(<App />);

    // The prompt lists the ingredient names of the recipes on this device once they are loaded.
    await waitFor(() => expect(document.querySelector('pre')?.textContent).toContain('Parmesanrinde'));
    await user.click(await screen.findByRole('button', { name: 'Prompt kopieren' }));
    const prompt = importPrompt(await knownIngredientNames(), await allTags());
    expect(writeText).toHaveBeenCalledWith(prompt);
    // The names the app already uses are in the prompt, so new recipes use the same ones.
    expect(prompt).toContain('Ei, Eigelb, Eiweiß');
    expect(prompt).toContain('Parmesanrinde');
    expect(await screen.findByRole('button', { name: 'Kopiert' })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Antwort der KI'), { target: { value: answer } });
    expect(await screen.findByText('Pfannkuchen')).toBeInTheDocument();
    expect(screen.getByText(/1 Zutaten · 2 Schritte/)).toBeInTheDocument();

    await user.selectOptions(await screen.findByLabelText('Kochbuch'), 'new');
    expect(screen.getByRole('button', { name: 'Rezept speichern' })).toBeDisabled();
    await user.type(screen.getByLabelText('Name des neuen Kochbuchs'), 'Omas Küche');
    await user.click(screen.getByRole('button', { name: 'Rezept speichern' }));

    expect(await screen.findByRole('heading', { name: 'Pfannkuchen' })).toBeInTheDocument();
    const book = await db.cookbooks.where('title').equals('Omas Küche').first();
    const saved = await db.recipes.where('title').equals('Pfannkuchen').first();
    expect(saved?.cookbookIds).toEqual([book?.id]);
    vi.unstubAllGlobals();
  });

  it('shows an error for an unusable answer', async () => {
    window.location.hash = '#/neu';
    render(<App />);
    fireEvent.change(await screen.findByLabelText('Antwort der KI'), { target: { value: 'Tut mir leid, das kann ich nicht.' } });
    expect(await screen.findByRole('alert')).toHaveTextContent('Kein Rezept');
    expect(screen.queryByRole('button', { name: /speichern/ })).not.toBeInTheDocument();
  });
});
