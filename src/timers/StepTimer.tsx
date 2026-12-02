import { useState } from 'react';
import { Pause, Play, Timer as TimerIcon } from 'lucide-react';
import { formatMinutes } from '../recipes/format';
import { useTimers } from './TimerContext';
import { TimerSheet } from './TimerBar';
import { formatClock, remainingSeconds, timerState } from './timers';

/** Start button for a step's timer; once started it shows the live time. The timer keeps running in the timer bar. */
export function StepTimer({ recipeId, recipeTitle, step, stepText, minutes }: { recipeId: number; recipeTitle: string; step: number; stepText: string; minutes: number }) {
  const api = useTimers();
  const [open, setOpen] = useState(false);
  const timer = api.find(recipeId, step);

  if (!timer)
    return (
      <button
        type="button"
        onClick={() => api.start({ recipeId, recipeTitle, step, stepText }, minutes)}
        className="mt-6 flex min-h-12 items-center gap-2 rounded-full bg-surface-2 px-5 font-medium hover:bg-border"
      >
        <TimerIcon size={20} aria-hidden />
        Timer starten · {formatMinutes(minutes)}
      </button>
    );

  const state = timerState(timer, api.now);
  const left = remainingSeconds(timer, api.now);
  return (
    <div className="mt-6 flex flex-wrap items-center gap-3">
      <button type="button" onClick={() => setOpen(true)} className="min-h-12 rounded-xl px-1 text-4xl font-semibold tabular-nums" aria-label="Timer öffnen">
        <span className={state === 'done' ? 'text-accent' : ''}>{state === 'done' ? 'Zeit ist um' : formatClock(left)}</span>
      </button>
      {state !== 'done' && (
        <button
          type="button"
          onClick={() => (state === 'paused' ? api.resume(timer.id) : api.pause(timer.id))}
          className="flex min-h-12 items-center gap-2 rounded-full bg-surface-2 px-5 font-medium hover:bg-border"
        >
          {state === 'paused' ? <Play size={18} aria-hidden /> : <Pause size={18} aria-hidden />}
          {state === 'paused' ? 'Weiter' : 'Pause'}
        </button>
      )}
      <button type="button" onClick={() => setOpen(true)} className="min-h-12 rounded-full px-4 text-sm font-medium text-accent">
        {state === 'done' ? 'Alarm aus …' : 'Mehr …'}
      </button>
      {open && <TimerSheet timer={timer} onClose={() => setOpen(false)} />}
    </div>
  );
}
