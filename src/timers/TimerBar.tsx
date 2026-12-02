import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BellRing, Minus, Pause, Play, Plus, RotateCcw, Square, Timer as TimerIcon, Info } from 'lucide-react';
import { Sheet } from '../ui/Sheet';
import { useTimers } from './TimerContext';
import { formatClock, remainingSeconds, timerState, type KitchenTimer } from './timers';

/** Running, paused and finished timers as a strip. Renders nothing without timers. */
export function TimerBar({ className = '' }: { className?: string }) {
  const { timers, now } = useTimers();
  const [openId, setOpenId] = useState<string | null>(null);
  const open = timers.find((t) => t.id === openId);
  if (!timers.length) return null;

  return (
    <>
      <div role="region" aria-label="Timer" className={`flex gap-2 overflow-x-auto px-3 py-2 ${className}`} data-scroll-x>
        {timers.map((t) => {
          const state = timerState(t, now);
          const left = remainingSeconds(t, now);
          const done = state === 'done';
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setOpenId(t.id)}
              aria-label={`Timer ${t.recipeTitle}, Schritt ${t.step + 1}: ${done ? 'fertig' : formatClock(left)}${state === 'paused' ? ', pausiert' : ''}`}
              className={`relative flex min-h-12 shrink-0 items-center gap-2 overflow-hidden rounded-full px-4 text-left ${
                done ? 'animate-pulse bg-accent text-accent-contrast' : 'bg-surface-2'
              }`}
            >
              {!done && (
                <span
                  aria-hidden
                  className="absolute inset-y-0 left-0 bg-accent/20"
                  style={{ width: `${(left / t.totalSeconds) * 100}%` }}
                />
              )}
              <span className="relative flex items-center gap-2">
                {done ? <BellRing size={18} aria-hidden /> : state === 'paused' ? <Pause size={16} aria-hidden /> : <TimerIcon size={16} aria-hidden />}
                <span className="font-semibold tabular-nums">{done ? 'Fertig' : formatClock(left)}</span>
                <span className={`max-w-40 truncate text-sm ${done ? '' : 'text-muted'}`}>
                  {t.step + 1}. {t.recipeTitle}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      {open && <TimerSheet timer={open} onClose={() => setOpenId(null)} />}
    </>
  );
}

function notifyHint(): string {
  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') return 'per Mitteilung, sofern das System die App nicht pausiert, sonst beim Zurückkehren';
  return 'erst, wenn du zur App zurückkehrst';
}

export function TimerSheet({ timer, onClose }: { timer: KitchenTimer; onClose: () => void }) {
  const api = useTimers();
  const state = timerState(timer, api.now);
  const left = remainingSeconds(timer, api.now);
  const done = state === 'done';
  const base = 'flex min-h-12 items-center justify-center gap-2 rounded-2xl px-3 text-center leading-tight font-medium';
  const btn = `${base} bg-surface-2 hover:bg-border`;
  const primary = `${base} bg-accent font-semibold text-accent-contrast hover:brightness-110`;

  return (
    <Sheet title={timer.recipeTitle} onClose={onClose}>
      <p className="text-sm font-semibold text-accent">Schritt {timer.step + 1}</p>
      <p className="mb-4 leading-relaxed">{timer.stepText}</p>
      <p className={`mb-1 text-center text-6xl font-semibold tabular-nums ${done ? 'text-accent' : ''}`} role="timer" aria-live="off">
        {done ? 'Zeit ist um' : formatClock(left)}
      </p>
      <p className="mb-5 text-center text-sm text-muted">
        {done ? `${formatClock(timer.totalSeconds)} abgelaufen` : state === 'paused' ? 'Pausiert' : `von ${formatClock(timer.totalSeconds)}`}
      </p>

      <div className="grid grid-cols-3 gap-2">
        {done ? (
          <button type="button" onClick={() => (api.remove(timer.id), onClose())} className={`${primary} col-span-3`}>
            <Square size={18} aria-hidden />
            Alarm aus
          </button>
        ) : (
          <>
            <button type="button" onClick={() => api.addTime(timer.id, -60)} className={btn} aria-label="Eine Minute weniger">
              <Minus size={18} aria-hidden />1 Min.
            </button>
            {state === 'paused' ? (
              <button type="button" onClick={() => api.resume(timer.id)} className={primary}>
                <Play size={18} aria-hidden />
                Weiter
              </button>
            ) : (
              <button type="button" onClick={() => api.pause(timer.id)} className={primary}>
                <Pause size={18} aria-hidden />
                Pause
              </button>
            )}
            <button type="button" onClick={() => api.addTime(timer.id, 60)} className={btn} aria-label="Eine Minute mehr">
              <Plus size={18} aria-hidden />1 Min.
            </button>
          </>
        )}
        <button type="button" onClick={() => api.addTime(timer.id, 300)} className={btn} aria-label="Fünf Minuten mehr">
          <Plus size={18} aria-hidden />5 Min.
        </button>
        <button type="button" onClick={() => api.restart(timer.id)} className={btn}>
          <RotateCcw size={18} aria-hidden />
          Neu
        </button>
        <Link to={`/rezept/${timer.recipeId}/kochen?schritt=${timer.step + 1}`} onClick={onClose} className={btn}>
          Zum Schritt
        </Link>
      </div>
      {!done && (
        <button
          type="button"
          onClick={() => (api.remove(timer.id), onClose())}
          className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl text-red-300 hover:bg-surface-2"
        >
          <Square size={16} aria-hidden />
          Timer beenden
        </button>
      )}
      <p className="mt-4 flex gap-2 text-sm text-muted">
        <Info size={16} className="mt-0.5 shrink-0" aria-hidden />
        <span>
          Der Ton kommt nur, solange die App offen ist. Der Bildschirm bleibt dafür an, solange ein Timer läuft. Bei Tastensperre oder in einer anderen
          App läuft die Zeit weiter, gemeldet wird sie {notifyHint()}.
        </span>
      </p>
    </Sheet>
  );
}
