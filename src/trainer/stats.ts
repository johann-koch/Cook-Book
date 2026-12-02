import type { CookSession, Recipe } from '../db/db';

/** Step time tracking based on timestamps, so a sleeping tab does not lose time. */
export interface Clock {
  /** Seconds already booked per step. */
  stepSeconds: number[];
  /** Start of the running segment; undefined while paused. */
  segmentStart?: number;
  step: number;
}

export function startClock(steps: number, now: number): Clock {
  return { stepSeconds: Array(steps).fill(0), segmentStart: now, step: 0 };
}

function book(c: Clock, now: number): number[] {
  if (c.segmentStart === undefined) return c.stepSeconds;
  const list = [...c.stepSeconds];
  // A render may use a "now" from before the segment started: never book negative time.
  list[c.step] = (list[c.step] ?? 0) + Math.max(0, now - c.segmentStart) / 1000;
  return list;
}

export const goToStep = (c: Clock, step: number, now: number): Clock => ({
  stepSeconds: book(c, now),
  segmentStart: c.segmentStart === undefined ? undefined : now,
  step,
});
export const pauseClock = (c: Clock, now: number): Clock => ({ ...c, stepSeconds: book(c, now), segmentStart: undefined });
export const resumeClock = (c: Clock, now: number): Clock => (c.segmentStart === undefined ? { ...c, segmentStart: now } : c);

export const currentStepSeconds = (c: Clock, now: number) => Math.floor(book(c, now)[c.step] ?? 0);
export const totalSeconds = (c: Clock, now: number) => Math.floor(book(c, now).reduce((a, b) => a + b, 0));
export const finishClock = (c: Clock, now: number) => book(c, now).map((s) => Math.round(s));

export const targetMinutes = (r: Recipe) => r.trainer?.targetMinutes ?? r.prepMinutes + r.cookMinutes;

export interface Summary {
  total: number;
  /** Positive: slower than target. */
  vsTarget?: number;
  /** Previous best (before this run) and the difference to it. */
  best?: number;
  vsBest?: number;
  isBest: boolean;
  last?: CookSession;
  /** Step where most time went, and how much that is above the recipe's own estimate if it has one. */
  slowestStep?: number;
}

export function summarize(recipe: Recipe, stepSeconds: number[], previous: CookSession[]): Summary {
  const total = stepSeconds.reduce((a, b) => a + b, 0);
  const target = targetMinutes(recipe) * 60;
  const best = previous.length ? Math.min(...previous.map((s) => s.totalSeconds)) : undefined;
  const last = [...previous].sort((a, b) => b.startedAt - a.startedAt)[0];
  // Waiting time (step.minutes) is not the cook's fault: compare only the extra time per step.
  const extra = stepSeconds.map((s, i) => s - (recipe.steps[i]?.minutes ?? 0) * 60);
  const top = extra.reduce((max, v, i, all) => (v > all[max]! ? i : max), 0);
  // Below half a minute of extra time no step is worth pointing out.
  const slowestStep = (extra[top] ?? 0) >= 30 ? top : undefined;
  return {
    total,
    vsTarget: target ? total - target : undefined,
    best,
    vsBest: best === undefined ? undefined : total - best,
    isBest: best === undefined || total < best,
    last,
    slowestStep,
  };
}

/** "+1:20" / "−0:45" */
export function formatDelta(seconds: number): string {
  const abs = Math.abs(Math.round(seconds));
  return `${seconds > 0 ? '+' : seconds < 0 ? '−' : '±'}${Math.floor(abs / 60)}:${String(abs % 60).padStart(2, '0')}`;
}
