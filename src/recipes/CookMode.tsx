import { useCallback, useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ListChecks, X } from 'lucide-react';
import { db, type Recipe } from '../db/db';
import { Ingredients, Tip } from './RecipePage';
import { StepTimer } from '../timers/StepTimer';
import { TimerBar } from '../timers/TimerBar';

/** Keeps the screen on while cooking, where supported. */
export function useWakeLock() {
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
  const [params] = useSearchParams();
  const recipe = useLiveQuery(async () => (await db.recipes.get(id)) ?? null, [id]);
  if (recipe === undefined) return null;
  if (recipe === null || recipe.steps.length === 0) return <p className="p-6">Rezept nicht gefunden.</p>;
  // Re-mount when a timer jumps to a step, so the view starts there.
  return <CookView key={`${recipe.id}-${params.get('schritt') ?? ''}`} recipe={recipe} />;
}

function CookView({ recipe }: { recipe: Recipe }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const servings = Number(params.get('portionen')) || recipe.servings;
  const [index, setIndex] = useState(() => Math.min(recipe.steps.length - 1, Math.max(0, Number(params.get('schritt') ?? 1) - 1)));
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
            {step.minutes ? (
              <StepTimer key={index} recipeId={recipe.id} recipeTitle={recipe.title} step={index} stepText={step.text} minutes={step.minutes} />
            ) : null}
            {step.tip && <Tip key={`tip-${index}`} text={step.tip} />}
          </div>
        </section>
      </div>

      <TimerBar className="shrink-0 border-t border-border" />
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
