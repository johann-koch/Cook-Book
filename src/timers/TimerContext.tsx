import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ring, unlockAudio } from './alarm';
import { getSettings } from '../settings/settings';
import { askNotificationPermission, notifyTimerDone } from './notify';
import { useWakeLock } from './wakeLock';
import * as T from './timers';
import type { KitchenTimer } from './timers';

const STORAGE_KEY = 'kitchen-timers';

interface TimerApi {
  timers: KitchenTimer[];
  now: number;
  start: (input: Pick<KitchenTimer, 'recipeId' | 'recipeTitle' | 'step' | 'stepText'>, minutes: number) => void;
  pause: (id: string) => void;
  resume: (id: string) => void;
  addTime: (id: string, seconds: number) => void;
  restart: (id: string) => void;
  remove: (id: string) => void;
  /** Timer of a given recipe step, if one exists. */
  find: (recipeId: number, step: number) => KitchenTimer | undefined;
}

const TimerCtx = createContext<TimerApi | null>(null);

function load(): KitchenTimer[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as KitchenTimer[];
  } catch {
    return [];
  }
}

export function TimerProvider({ children }: { children: ReactNode }) {
  const [timers, setTimers] = useState<KitchenTimer[]>(load);
  const [now, setNow] = useState(() => Date.now());
  const rungAt = useRef(new Map<string, number>());

  useEffect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(timers)), [timers]);

  // Tick only while something runs.
  const anyRunning = timers.some((t) => t.endsAt !== undefined);
  useEffect(() => {
    if (!anyRunning) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [anyRunning]);

  // Keep the screen on while a timer runs or rings: a locked or hidden web app cannot make a sound.
  const anyDone = timers.some((t) => T.timerState(t, now) === 'done');
  useWakeLock(anyRunning || anyDone);

  // Wake up exactly when the next timer ends; matters when the tab is hidden and the interval is throttled.
  const nextEnd = Math.min(...timers.map((t) => t.endsAt ?? Infinity));
  useEffect(() => {
    if (!Number.isFinite(nextEnd)) return;
    const id = window.setTimeout(() => setNow(Date.now()), Math.max(0, nextEnd - Date.now()) + 50);
    return () => window.clearTimeout(id);
  }, [nextEnd]);

  // Ring when a timer finishes and repeat until it is dismissed or changed.
  useEffect(() => {
    let shouldRing = false;
    for (const t of timers) {
      if (T.timerState(t, now) !== 'done') {
        rungAt.current.delete(t.id);
        continue;
      }
      const last = rungAt.current.get(t.id);
      // A finished timer rings again at the chosen interval until it is dismissed.
      if (last === undefined || now - last >= getSettings().ringEvery * 1000) {
        rungAt.current.set(t.id, now);
        shouldRing = true;
        if (last === undefined && document.visibilityState === 'hidden')
          void notifyTimerDone(t.id, `Timer abgelaufen: ${t.recipeTitle}`, `Schritt ${t.step + 1}: ${t.stepText}`);
      }
    }
    if (shouldRing) ring();
  }, [timers, now]);

  const update = useCallback((id: string, fn: (t: KitchenTimer, now: number) => KitchenTimer) => {
    const at = Date.now();
    setNow(at);
    setTimers((list) => list.map((t) => (t.id === id ? fn(t, at) : t)));
  }, []);

  const api = useMemo<TimerApi>(
    () => ({
      timers,
      now,
      start: (input, minutes) => {
        unlockAudio();
        void askNotificationPermission();
        const at = Date.now();
        setNow(at);
        setTimers((list) => [...list.filter((t) => !(t.recipeId === input.recipeId && t.step === input.step)), T.createTimer(input, minutes, at)]);
      },
      pause: (id) => update(id, T.pause),
      resume: (id) => update(id, T.resume),
      addTime: (id, seconds) => update(id, (t, at) => T.addTime(t, seconds, at)),
      restart: (id) => update(id, T.restart),
      remove: (id) => setTimers((list) => list.filter((t) => t.id !== id)),
      find: (recipeId, step) => timers.find((t) => t.recipeId === recipeId && t.step === step),
    }),
    [timers, now, update],
  );

  return <TimerCtx.Provider value={api}>{children}</TimerCtx.Provider>;
}

export function useTimers(): TimerApi {
  const api = useContext(TimerCtx);
  if (!api) throw new Error('useTimers outside TimerProvider');
  return api;
}
