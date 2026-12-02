import { DAY_SHORT } from '../db/db';

export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

/** "Mo, Di, Fr" for a selection, "7 Tage" for the whole week. */
export function daysSummary(days: number[]): string {
  if (days.length === 7) return '7 Tage';
  return [...days].sort((a, b) => a - b).map((d) => DAY_SHORT[d]).join(', ');
}

/** Toggles a weekday, keeps the list sorted and never empty. */
export function toggleDay(days: number[], day: number): number[] {
  const next = days.includes(day) ? days.filter((d) => d !== day) : [...days, day];
  return next.length ? next.sort((a, b) => a - b) : days;
}

/** The day to show first: today if it is in the plan, otherwise the plan's first day. */
export const pickDay = (days: number[], wanted: number) => (days.includes(wanted) ? wanted : (days[0] ?? 0));
