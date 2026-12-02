import { describe, expect, it } from 'vitest';
import { daysSummary, pickDay, toggleDay } from './days';

describe('days', () => {
  it('summarizes', () => {
    expect(daysSummary([0, 1, 2, 3, 4, 5, 6])).toBe('7 Tage');
    expect(daysSummary([4, 0, 1])).toBe('Mo, Di, Fr');
  });
  it('toggles sorted and never empties', () => {
    expect(toggleDay([0, 4], 1)).toEqual([0, 1, 4]);
    expect(toggleDay([0, 4], 0)).toEqual([4]);
    expect(toggleDay([4], 4)).toEqual([4]);
  });
  it('picks today if planned, else the first day', () => {
    expect(pickDay([0, 1, 4], 4)).toBe(4);
    expect(pickDay([0, 1, 4], 2)).toBe(0);
  });
});
