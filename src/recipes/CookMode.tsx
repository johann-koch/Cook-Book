import { useCallback, useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ListChecks, Pause, Play, RotateCcw, X } from 'lucide-react';
import { db, type Recipe } from '../db/db';
import { Ingredients, Tip } from './RecipePage';

/** Keeps the screen on while cooking, where supported. */
function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    const request = () => {
      if (document.visibilityState === 'visible' && navigator.wakeLock)
        navigator.wakeLock.request('screen').then((l) => (lock = l), () => {});
    };
    request();
    document.addEventListener('visibilitychange', request);
    return () => {
      document.removeEventListener('visibilitychange', request);
      void lock?.release().catch(() => {});
    };
  }, []);
}

export function CookMode() {
  const id = Number(useParams().id);
  const recipe = useLiveQuery(async () => (await db.recipes.get(id)) ?? null, [id]);
  if (recipe === undefined) return null;
  if (recipe === null || recipe.steps.length === 0) return <p className="p-6">Rezept nicht gefunden.</p>;
  return <CookView recipe={recipe} />;
}

function CookView({ recipe }: { recipe: Recipe }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const servings = Number(params.get('portionen')) || recipe.servings;
  const [index, setIndex] = useState(0);
  const [showIngredients, setShowIngredients] = useState(false);
  const step = recipe.steps[index]!;
  const last = recipe.steps.length - 1;
  useWakeLock();

  const exit = useCallback(() => navigate(`/rezept/${recipe.id}`, { replace: true }), [navigate, recipe.id]);
  const go = useCallback((d: number) => setIndex((i) => Math.min(last, Math.max(0, i + d))), [last]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'Escape') exit();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, exit]);

  return (
    <div
      className="flex h-full flex-col bg-bg"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
    >
      <header className="flex items-center gap-2 px-2 py-2 sm:px-4">
        <button type="button" onClick={exit} aria-label="Kochmodus beenden" className="grid size-11 place-items-center rounded-full hover:bg-surface">
          <X size={24} aria-hidden />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{recipe.title}</p>
          <p className="text-sm text-muted">
            Schritt {index + 1} von {recipe.steps.length}
          </p>
        </div>
        <button
          type="button"
          aria-pressed={showIngredients}
          onClick={() => setShowIngredients((s) => !s)}
          className={`flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium lg:hidden ${showIngredients ? 'bg-accent text-accent-contrast' : 'bg-surface-2'}`}
        >
          <ListChecks size={18} aria-hidden />
          Zutaten
        </button>
      </header>

      <div className="h-1 bg-surface-2" aria-hidden>
        <div className="h-full bg-accent transition-[width]" style={{ width: `${((index + 1) / recipe.steps.length) * 100}%` }} />
      </div>

      <div className="flex min-h-0 flex-1">
        <aside
          className={`${showIngredients ? 'block' : 'hidden'} w-full overflow-y-auto border-border p-4 sm:p-6 lg:block lg:w-80 lg:shrink-0 lg:border-r`}
        >
          <h2 className="mb-2 text-lg font-semibold">Zutaten für {servings}</h2>
          <Ingredients recipe={recipe} factor={servings / recipe.servings} />
        </aside>

        <section
          className={`${showIngredients ? 'hidden' : 'flex'} min-w-0 flex-1 flex-col overflow-y-auto px-5 py-6 sm:px-10 lg:flex`}
          aria-live="polite"
        >
          <div className="mx-auto my-auto w-full max-w-3xl">
            <p className="mb-3 text-sm font-semibold tracking-widest text-accent uppercase">Schritt {index + 1}</p>
            <p className="text-2xl leading-snug sm:text-3xl lg:text-4xl">{step.text}</p>
            {step.minutes ? <StepTimer key={index} minutes={step.minutes} /> : null}
            {step.tip && <Tip key={`tip-${index}`} text={step.tip} />}
          </div>
        </section>
      </div>

      <nav className="grid grid-cols-2 gap-3 p-3 sm:p-4" aria-label="Schritte">
        <button
          type="button"
          onClick={() => go(-1)}
          disabled={index === 0}
          className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-surface-2 text-lg font-medium disabled:opacity-30"
        >
          <ChevronLeft size={24} aria-hidden />
          Zurück
        </button>
        {index < last ? (
          <button
            type="button"
            onClick={() => go(1)}
            className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-accent text-lg font-semibold text-accent-contrast"
          >
            Weiter
            <ChevronRight size={24} aria-hidden />
          </button>
        ) : (
          <button type="button" onClick={exit} className="min-h-14 rounded-2xl bg-accent text-lg font-semibold text-accent-contrast">
            Fertig
          </button>
        )}
      </nav>
    </div>
  );
}

function StepTimer({ minutes }: { minutes: number }) {
  const total = minutes * 60;
  const [left, setLeft] = useState(total);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => window.clearInterval(t);
  }, [running]);

  useEffect(() => {
    if (left === 0 && running) {
      setRunning(false);
      navigator.vibrate?.([300, 150, 300]);
      beep();
    }
  }, [left, running]);

  const h = Math.floor(left / 3600);
  const m = Math.floor((left % 3600) / 60);
  const s = left % 60;
  const label = `${h ? `${h}:` : ''}${String(m).padStart(h ? 2 : 1, '0')}:${String(s).padStart(2, '0')}`;

  return (
    <div className="mt-6 flex flex-wrap items-center gap-3">
      <span className={`text-4xl font-semibold tabular-nums ${left === 0 ? 'text-accent' : ''}`} role="timer">
        {left === 0 ? 'Zeit ist um' : label}
      </span>
      <button
        type="button"
        onClick={() => (left === 0 ? (setLeft(total), setRunning(true)) : setRunning((r) => !r))}
        className="flex min-h-11 items-center gap-2 rounded-full bg-surface-2 px-5 font-medium"
      >
        {running ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}
        {running ? 'Pause' : left === total ? 'Timer starten' : left === 0 ? 'Neu starten' : 'Weiter'}
      </button>
      {left !== total && left !== 0 && (
        <button
          type="button"
          aria-label="Timer zurücksetzen"
          onClick={() => (setRunning(false), setLeft(total))}
          className="grid size-11 place-items-center rounded-full bg-surface-2"
        >
          <RotateCcw size={18} aria-hidden />
        </button>
      )}
    </div>
  );
}

function beep() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    osc.frequency.value = 880;
    osc.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
    osc.onended = () => void ctx.close();
  } catch {
    // Audio not available; vibration (if any) has to do.
  }
}
