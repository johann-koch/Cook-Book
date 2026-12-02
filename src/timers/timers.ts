/** A kitchen timer. Running timers store their end time, so they stay correct across reloads and sleeping tabs. */
export interface KitchenTimer {
  id: string;
  recipeId: number;
  recipeTitle: string;
  /** 0-based step index the timer belongs to. */
  step: number;
  stepText: string;
  /** Full length in seconds, grows with +1/+5 min. */
  totalSeconds: number;
  /** Set while running. */
  endsAt?: number;
  /** Set while paused. */
  pausedRemaining?: number;
}

export type TimerState = 'running' | 'paused' | 'done';

export function remainingSeconds(t: KitchenTimer, now: number): number {
  if (t.endsAt !== undefined) return Math.max(0, Math.ceil((t.endsAt - now) / 1000));
  return t.pausedRemaining ?? t.totalSeconds;
}

export function timerState(t: KitchenTimer, now: number): TimerState {
  if (t.endsAt === undefined) return 'paused';
  return t.endsAt <= now ? 'done' : 'running';
}

export function createTimer(
  input: Pick<KitchenTimer, 'recipeId' | 'recipeTitle' | 'step' | 'stepText'>,
  minutes: number,
  now: number,
): KitchenTimer {
  const totalSeconds = Math.round(minutes * 60);
  return { ...input, id: `${input.recipeId}-${input.step}-${now}`, totalSeconds, endsAt: now + totalSeconds * 1000 };
}

export function pause(t: KitchenTimer, now: number): KitchenTimer {
  if (t.endsAt === undefined) return t;
  return { ...t, endsAt: undefined, pausedRemaining: remainingSeconds(t, now) };
}

export function resume(t: KitchenTimer, now: number): KitchenTimer {
  if (t.endsAt !== undefined) return t;
  return { ...t, endsAt: now + (t.pausedRemaining ?? t.totalSeconds) * 1000, pausedRemaining: undefined };
}

/** Adds (or removes, if negative) time. A finished timer starts running again. */
export function addTime(t: KitchenTimer, seconds: number, now: number): KitchenTimer {
  const remaining = Math.max(0, remainingSeconds(t, now) + seconds);
  const totalSeconds = Math.max(t.totalSeconds + seconds, remaining, 1);
  if (t.endsAt === undefined) return { ...t, totalSeconds, pausedRemaining: remaining };
  return { ...t, totalSeconds, endsAt: now + remaining * 1000 };
}

export function restart(t: KitchenTimer, now: number): KitchenTimer {
  return { ...t, endsAt: now + t.totalSeconds * 1000, pausedRemaining: undefined };
}

export function formatClock(value: number): string {
  const seconds = Math.max(0, Math.round(value));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const mm = h ? String(m).padStart(2, '0') : String(m);
  return `${h ? `${h}:` : ''}${mm}:${String(s).padStart(2, '0')}`;
}
