import { describe, expect, it } from 'vitest';
import type { CookSession, Recipe } from '../db/db';
import { currentStepSeconds, finishClock, formatDelta, goToStep, pauseClock, resumeClock, startClock, summarize, totalSeconds } from './stats';

const recipe = {
  id: 1,
  title: 'Test',
  cookbookIds: [],
  category: 'main',
  servings: 2,
  prepMinutes: 10,
  cookMinutes: 10,
  difficulty: 2,
  tags: [],
  ingredients: [],
  steps: [{ text: 'a' }, { text: 'b', minutes: 10 }, { text: 'c' }],
  createdAt: 0,
} as Recipe;

const session = (id: number, totalSeconds: number, startedAt: number, note?: string): CookSession => ({ id, recipeId: 1, startedAt, totalSeconds, stepSeconds: [], note });

describe('clock', () => {
  it('books time per step and excludes pauses', () => {
    let c = startClock(3, 0);
    c = goToStep(c, 1, 60_000);
    expect(currentStepSeconds(c, 90_000)).toBe(30);
    c = pauseClock(c, 120_000);
    c = resumeClock(c, 600_000);
    c = goToStep(c, 2, 660_000);
    expect(totalSeconds(c, 690_000)).toBe(60 + 120 + 30);
    c = goToStep(c, 0, 700_000);
    expect(finishClock(c, 710_000)).toEqual([70, 120, 40]);
  });
});

describe('summarize', () => {
  it('first run is a best time and compares with the target', () => {
    const s = summarize(recipe, [300, 700, 100], []);
    expect(s).toMatchObject({ total: 1100, vsTarget: -100, isBest: true, best: undefined });
  });

  it('compares with best and last run', () => {
    const s = summarize(recipe, [300, 700, 100], [session(1, 1000, 1, 'Schneller schneiden'), session(2, 1300, 2, 'Mehr Salz')]);
    expect(s).toMatchObject({ best: 1000, vsBest: 100, isBest: false });
    expect(s.last?.note).toBe('Mehr Salz');
  });

  it('finds the slowest step without counting waiting time', () => {
    // Step 2 took longest in total, but 600 s of it is the stated waiting time.
    expect(summarize(recipe, [300, 700, 100], []).slowestStep).toBe(0);
    expect(summarize(recipe, [100, 900, 100], []).slowestStep).toBe(1);
    expect(summarize(recipe, [10, 600, 20], []).slowestStep).toBeUndefined();
  });

  it('uses the trainer target time when set', () => {
    expect(summarize({ ...recipe, trainer: { targetMinutes: 15, skills: [], miseEnPlace: [], workflow: [], progression: [] } }, [900], []).vsTarget).toBe(0);
  });
});

describe('formatDelta', () => {
  it('formats signed minutes', () => {
    expect(formatDelta(80)).toBe('+1:20');
    expect(formatDelta(-45)).toBe('−0:45');
    expect(formatDelta(0)).toBe('±0:00');
  });
});

describe('stale render time', () => {
  it('never shows negative step time when "now" lags behind a step change', () => {
    const c = goToStep(startClock(2, 0), 1, 10_000);
    expect(currentStepSeconds(c, 9_500)).toBe(0);
    expect(totalSeconds(c, 9_500)).toBe(10);
  });
});
