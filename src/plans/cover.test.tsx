import { describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { db } from '../db/db';
import { seedIfEmpty } from '../db/seed';
import { packageToHtml } from '../share/html';
import { exportPlan, importPackage, readPackage } from '../share/package';
import { STANDARD_COLORS, planColor } from '../ui/colors';
import { createPlan } from './actions';

describe('plan covers', () => {
  it('gives new plans different colors and older plans one from their id', async () => {
    const a = (await db.plans.get(await createPlan()))!;
    const b = (await db.plans.get(await createPlan()))!;
    expect(a.color).toBeDefined();
    expect(a.color).not.toBe(b.color);
    expect(planColor({ id: 1 })).toBe(STANDARD_COLORS[3].hex);
  });

  it('changes the color in the plan settings and keeps it in a shared file', async () => {
    await seedIfEmpty();
    const id = await createPlan();
    window.location.hash = `#/plan/${id}`;
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Einstellungen' }));
    await user.click(within(screen.getByRole('radiogroup', { name: 'Farbe: Standardfarben' })).getByRole('radio', { name: 'Lila' }));
    await waitFor(async () => expect((await db.plans.get(id))!.color).toBe('#9b7bc9'));

    const file = readPackage(packageToHtml(await exportPlan(id)));
    await db.plans.clear();
    await importPackage(file);
    expect((await db.plans.toArray())[0]!.color).toBe('#9b7bc9');
  });
});
