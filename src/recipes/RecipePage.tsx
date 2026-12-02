import { ShareButton } from '../share/ShareButton';
import { exportRecipe } from '../share/package';
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { BookPlus, CalendarPlus, ChefHat, Clock, Dumbbell, Gauge, Heart, Lightbulb, Minus, Pencil, Plus, Trophy } from 'lucide-react';
import { setFavorite } from '../db/actions';
import { formatClock } from '../timers/timers';
import { NutritionCard } from '../nutrition/NutritionCard';
import { useSettings } from '../settings/settings';
import { AddToPlan } from '../plans/AddToPlan';
import { AddToCookbook } from '../library/AddToCookbook';
import { RecipePhoto } from '../photos/PhotoViews';
import { CATEGORY_LABEL, DIFFICULTY_LABEL, db, type Recipe } from '../db/db';
import { BackButton, Empty, Page, categoryColor } from '../ui/ui';
import { formatMinutes, formatQuantity, groupIngredients, ingredientLabel } from './format';

export function RecipePage() {
  const id = Number(useParams().id);
  const recipe = useLiveQuery(async () => (await db.recipes.get(id)) ?? null, [id]);

  if (recipe === undefined) return null;
  if (recipe === null) {
    return (
      <Page>
        <BackButton />
        <Empty>Rezept nicht gefunden.</Empty>
      </Page>
    );
  }
  return <RecipeView key={recipe.id} recipe={recipe} />;
}

function RecipeView({ recipe }: { recipe: Recipe }) {
  const [params] = useSearchParams();
  const [servings, setServings] = useState(() => Number(params.get('portionen')) || recipe.servings);
  const factor = servings / recipe.servings;
  const [planning, setPlanning] = useState(false);
  const [collecting, setCollecting] = useState(false);
  const books = useLiveQuery(async () => (await db.cookbooks.bulkGet(recipe.cookbookIds)).filter((b) => !!b), [recipe.cookbookIds.join()]);
  const sessions = useLiveQuery(() => db.sessions.where('recipeId').equals(recipe.id).toArray(), [recipe.id]);
  const best = sessions?.length ? Math.min(...sessions.map((s) => s.totalSeconds)) : undefined;

  return (
    <Page wide>
      <div className="flex items-center justify-between gap-2">
        <BackButton fallback="/rezepte" />
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-pressed={!!recipe.favorite}
            aria-label="Favorit"
            title={recipe.favorite ? 'Aus den Favoriten nehmen' : 'Als Favorit merken'}
            onClick={() => void setFavorite(recipe.id, !recipe.favorite)}
            className={`grid size-11 place-items-center rounded-full hover:bg-surface ${recipe.favorite ? 'text-accent' : 'text-muted hover:text-text'}`}
          >
            <Heart size={20} aria-hidden fill={recipe.favorite ? 'currentColor' : 'none'} />
          </button>
          <Link
            to={`/rezept/${recipe.id}/bearbeiten`}
            className="flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium text-muted hover:bg-surface hover:text-text"
          >
            <Pencil size={16} aria-hidden />
            Bearbeiten
          </Link>
        </div>
      </div>
      <header className="mt-2 mb-6 grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(16rem,24rem)] md:items-start lg:gap-8">
        <div className="order-last min-w-0 md:order-first">
          <p className="text-sm font-medium" style={{ color: categoryColor(recipe.category) }}>
            {CATEGORY_LABEL[recipe.category]}
          </p>
          <h1 className="text-3xl font-bold tracking-tight break-words sm:text-4xl">{recipe.title}</h1>
          {recipe.description && <p className="mt-2 max-w-2xl text-muted">{recipe.description}</p>}
          {recipe.tags.length > 0 && (
            <ul aria-label="Stichworte" className="mt-3 flex flex-wrap gap-2">
              {recipe.tags.map((t) => (
                <li key={t} className="max-w-full">
                  <Link
                    to={`/rezepte?tag=${encodeURIComponent(t)}`}
                    className="inline-flex min-h-11 max-w-full items-center rounded-full border border-border px-4 text-sm break-all text-muted hover:text-text"
                  >
                    {t}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <li className="flex items-center gap-2">
              <Clock size={18} aria-hidden className="text-muted" />
              {formatMinutes(recipe.prepMinutes + recipe.cookMinutes)}
              {recipe.cookMinutes > 0 && (
                <span className="text-muted">
                  ({formatMinutes(recipe.prepMinutes)} Vorbereitung)
                </span>
              )}
            </li>
            <li className="flex items-center gap-2">
              <Gauge size={18} aria-hidden className="text-muted" />
              {DIFFICULTY_LABEL[recipe.difficulty]}
            </li>
            {best !== undefined && (
              <li className="flex items-center gap-2">
                <Trophy size={18} aria-hidden className="text-muted" />
                Bestzeit {formatClock(best)} · {sessions!.length}× trainiert
              </li>
            )}
            {recipe.source && <li className="text-muted">Quelle: {recipe.source}</li>}
          </ul>
          {books && books.length > 0 && (
            <p className="mt-3 flex flex-wrap items-center gap-x-1 text-sm text-muted">
              In
              {books.map((b, i) => (
                <span key={b!.id}>
                  <Link to={`/kochbuch/${b!.id}`} className="inline-flex min-h-11 items-center font-medium text-text hover:text-accent">
                    {b!.title}
                  </Link>
                  {i < books.length - 1 && ','}
                </span>
              ))}
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            <Link
              to={`/rezept/${recipe.id}/kochen?portionen=${servings}`}
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-6 font-semibold text-accent-contrast hover:brightness-110"
            >
              <ChefHat size={20} aria-hidden />
              Kochmodus starten
            </Link>
            <Link
              to={`/rezept/${recipe.id}/trainer?portionen=${servings}`}
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-surface-2 px-5 font-medium hover:bg-border"
            >
              <Dumbbell size={20} aria-hidden />
              Kochtrainer
            </Link>
            <button
              type="button"
              onClick={() => setPlanning(true)}
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-surface-2 px-5 font-medium hover:bg-border"
            >
              <CalendarPlus size={20} aria-hidden />
              Zum Wochenplan
            </button>
            <button
              type="button"
              onClick={() => setCollecting(true)}
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-surface-2 px-5 font-medium hover:bg-border"
            >
              <BookPlus size={20} aria-hidden />
              Zu Kochbuch hinzufügen
            </button>
            <ShareButton load={() => exportRecipe(recipe.id)} />
          </div>
        </div>
        <RecipePhoto recipe={recipe} />
        {collecting && <AddToCookbook recipe={recipe} onClose={() => setCollecting(false)} />}
        {planning && <AddToPlan recipe={recipe} servings={servings} onClose={() => setPlanning(false)} />}
      </header>

      <div className="grid gap-8 md:grid-cols-[minmax(15rem,19rem)_1fr] lg:gap-12">
        <aside className="md:sticky md:top-4 md:self-start">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">Zutaten</h2>
            <ServingsStepper value={servings} onChange={setServings} />
          </div>
          <Ingredients recipe={recipe} factor={factor} />
          {recipe.nutrition && <NutritionCard nutrition={recipe.nutrition} servings={servings} />}
        </aside>

        <section aria-labelledby="h-steps">
          <h2 id="h-steps" className="mb-3 text-xl font-semibold">
            Zubereitung
          </h2>
          <ol className="flex flex-col gap-5">
            {recipe.steps.map((step, i) => (
              <li key={i} className="flex gap-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-2 font-semibold">{i + 1}</span>
                <div className="min-w-0 flex-1 pt-1.5">
                  <p className="leading-relaxed">{step.text}</p>
                  {step.minutes ? <p className="mt-1 text-sm text-muted">ca. {formatMinutes(step.minutes)}</p> : null}
                  {step.tip && <Tip text={step.tip} />}
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </Page>
  );
}

export function ServingsStepper({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center rounded-full bg-surface-2" role="group" aria-label="Portionen">
      <button
        type="button"
        aria-label="Weniger Portionen"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
        className="grid size-11 place-items-center rounded-full disabled:opacity-30"
      >
        <Minus size={18} aria-hidden />
      </button>
      <span className="min-w-[5.5rem] text-center text-sm tabular-nums" aria-live="polite">
        {value} {value === 1 ? 'Portion' : 'Portionen'}
      </span>
      <button
        type="button"
        aria-label="Mehr Portionen"
        disabled={value >= 50}
        onClick={() => onChange(value + 1)}
        className="grid size-11 place-items-center rounded-full disabled:opacity-30"
      >
        <Plus size={18} aria-hidden />
      </button>
    </div>
  );
}

export function Ingredients({ recipe, factor }: { recipe: Recipe; factor: number }) {
  return (
    <div className="flex flex-col gap-4">
      {groupIngredients(recipe.ingredients).map(({ group, items }) => (
        <div key={group ?? ''}>
          {group && <h3 className="mb-1 text-sm font-semibold text-muted">{group}</h3>}
          <ul className="divide-y divide-border">
            {items.map((ing, i) => (
              <li key={i} className="grid grid-cols-[5.5rem_1fr] gap-3 py-2.5">
                <span className="text-right font-medium tabular-nums">{formatQuantity(ing, factor)}</span>
                <span>
                  {ingredientLabel(ing, factor)}
                  {ing.note && <span className="text-muted">, {ing.note}</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function Tip({ text }: { text: string }) {
  const { tipsOpen } = useSettings();
  return (
    // key: changing the setting resets tips the user opened or closed by hand.
    <details key={String(tipsOpen)} open={tipsOpen} className="group mt-2">
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full text-sm font-medium text-accent">
        <Lightbulb size={16} aria-hidden />
        <span className="group-open:hidden">Tipp anzeigen</span>
        <span className="hidden group-open:inline">Tipp</span>
      </summary>
      <p className="rounded-xl bg-surface p-3 text-sm leading-relaxed">{text}</p>
    </details>
  );
}
