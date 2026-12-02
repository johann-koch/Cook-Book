import { describe, expect, it } from 'vitest';
import { addTime, createTimer, formatClock, pause, remainingSeconds, restart, resume, timerState } from './timers';

const base = { recipeId: 1, recipeTitle: 'Suppe', step: 2, stepText: 'Köcheln' };
const t0 = 1_000_000;

describe('kitchen timer', () => {
  it('counts down from its end time', () => {
    const t = createTimer(base, 5, t0);
    expect(remainingSeconds(t, t0)).toBe(300);
    expect(remainingSeconds(t, t0 + 61_000)).toBe(239);
    expect(timerState(t, t0 + 299_000)).toBe('running');
    expect(timerState(t, t0 + 300_000)).toBe('done');
    expect(remainingSeconds(t, t0 + 400_000)).toBe(0);
  });

  it('pauses and resumes without losing time', () => {
    const paused = pause(createTimer(base, 5, t0), t0 + 100_000);
    expect(timerState(paused, t0 + 999_000)).toBe('paused');
    expect(remainingSeconds(paused, t0 + 999_000)).toBe(200);
    const resumed = resume(paused, t0 + 999_000);
    expect(remainingSeconds(resumed, t0 + 1_049_000)).toBe(150);
  });

  it('adds and removes time, also after it finished', () => {
    const t = createTimer(base, 1, t0);
    expect(remainingSeconds(addTime(t, 60, t0 + 30_000), t0 + 30_000)).toBe(90);
    expect(remainingSeconds(addTime(t, -120, t0), t0)).toBe(0);
    const extended = addTime(t, 60, t0 + 90_000);
    expect(timerState(extended, t0 + 90_000)).toBe('running');
    expect(remainingSeconds(extended, t0 + 90_000)).toBe(60);
    expect(remainingSeconds(addTime(pause(t, t0), 300, t0), t0 + 999_000)).toBe(360);
  });

  it('restarts with the full length', () => {
    const t = restart(addTime(createTimer(base, 1, t0), 60, t0), t0 + 500_000);
    expect(remainingSeconds(t, t0 + 500_000)).toBe(120);
  });

  it('formats as clock', () => {
    expect(formatClock(65)).toBe('1:05');
    expect(formatClock(3725)).toBe('1:02:05');
    expect(formatClock(0)).toBe('0:00');
  });
});
