import type { WeekPlan } from '../db/db';

const KEY = 'current-plan';

/** The plan opened last counts as the current week; remembered per device. */
export function rememberPlan(id: number): void {
  localStorage.setItem(KEY, String(id));
}

/** Last opened plan if it still exists, otherwise the newest. */
export function currentPlan(plans: WeekPlan[]): WeekPlan | undefined {
  const id = Number(localStorage.getItem(KEY));
  return plans.find((p) => p.id === id) ?? [...plans].sort((a, b) => b.createdAt - a.createdAt)[0];
}

/** 0 = Monday, like the plans. */
export const weekday = (date = new Date()) => (date.getDay() + 6) % 7;

/** Cooking days of the plan from today on, wrapping into next week; today first if it is one. */
export function upcomingDays(days: readonly number[], today: number): number[] {
  return [...days].sort((a, b) => ((a - today + 7) % 7) - ((b - today + 7) % 7));
}
