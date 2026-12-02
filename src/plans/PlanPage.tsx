import { daysSummary, pickDay } from './days';
import { PlanCover } from './PlanCover';
import { useEffect, useMemo, useState } from 'react';
import { rememberPlan } from './current';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useParams } from 'react-router-dom';
import { ArrowUp, BookOpen, MoreVertical, Plus, Settings2, ShoppingCart, Sparkles, Trash2 } from 'lucide-react';
import { DAY_LONG, DAY_SHORT, MEALS, MEAL_LABEL, db, type Meal, type PlanEntry, type Recipe, type WeekPlan } from '../db/db';
import { ServingsStepper } from '../recipes/RecipePage';
import { Sheet } from '../ui/Sheet';
import { BackButton, Empty, Page, categoryColor } from '../ui/ui';
import { addEntry, moveEntryUp, removeEntry, setEntryServings } from './actions';
import { GenerateDialog } from './GenerateDialog';
import { PlanSettings } from './PlanSettings';
import { RecipePicker } from './RecipePicker';

type Slot = { day: number; meal: Meal };

export function PlanPage() {
  const id = Number(useParams().id);
  const plan = useLiveQuery(async () => (await db.plans.get(id)) ?? null, [id]);
  useEffect(() => {
    if (plan) rememberPlan(plan.id);
  }, [plan]);
  const entries = useLiveQuery(() => db.planEntries.where('planId').equals(id).toArray(), [id]);
  const recipes = useLiveQuery(async () => new Map((await db.recipes.toArray()).map((r) => [r.id, r])), []);

  if (plan === undefined) return null;
  if (plan === null)
    return (
      <Page>
        <BackButton fallback="/plaene" />
        <Empty>Wochenplan nicht gefunden.</Empty>
      </Page>
    );
  return <PlanView plan={plan} entries={entries ?? []} recipes={recipes ?? new Map()} />;
}

function PlanView({ plan, entries, recipes }: { plan: WeekPlan; entries: PlanEntry[]; recipes: Map<number, Recipe> }) {
  const today = (new Date().getDay() + 6) % 7;
  const [day, setDay] = useState(today);
  const [adding, setAdding] = useState<Slot | null>(null);
  const [editing, setEditing] = useState<PlanEntry | null>(null);
  const [dialog, setDialog] = useState<'generate' | 'settings' | null>(null);
  const shownDay = pickDay(plan.days, day);

  const bySlot = useMemo(() => {
    const map = new Map<string, PlanEntry[]>();
    for (const e of entries) {
      if (!recipes.has(e.recipeId)) continue;
      const key = `${e.day}|${e.meal}`;
      map.set(key, [...(map.get(key) ?? []), e]);
    }
    for (const list of map.values()) list.sort((a, b) => a.order - b.order);
    return map;
  }, [entries, recipes]);
  const meals = MEALS.filter((m) => plan.meals.includes(m));
  const visibleCount = entries.filter((e) => plan.days.includes(e.day) && plan.meals.includes(e.meal) && recipes.has(e.recipeId)).length;
  const countFor = (d: number) => meals.reduce((n, m) => n + (bySlot.get(`${d}|${m}`)?.length ?? 0), 0);

  const column = (d: number) => (
    <DayColumn
      key={d}
      day={d}
      meals={meals}
      bySlot={bySlot}
      recipes={recipes}
      onAdd={(meal) => setAdding({ day: d, meal })}
      onEdit={setEditing}
    />
  );

  return (
    <Page wide>
      <BackButton fallback="/plaene" />
      <header className="mt-2 mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="flex min-w-0 items-end gap-4">
          <PlanCover plan={plan} showName={false} className="w-20 shrink-0 sm:w-28" />
          <div className="min-w-0">
          <p className="text-sm text-muted">Wochenplan</p>
          <h1 className="text-3xl font-bold tracking-tight break-words">{plan.name}</h1>
          <p className="text-sm text-muted">
            {daysSummary(plan.days)} · {plan.servings} {plan.servings === 1 ? 'Person' : 'Personen'} · {visibleCount} Rezepte
          </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setDialog('generate')}
            className="flex min-h-11 items-center gap-2 rounded-full bg-accent px-5 font-semibold text-accent-contrast hover:brightness-110"
          >
            <Sparkles size={18} aria-hidden />
            Automatisch füllen
          </button>
          <button
            type="button"
            onClick={() => setDialog('settings')}
            className="flex min-h-11 items-center gap-2 rounded-full bg-surface-2 px-4 font-medium hover:bg-border"
          >
            <Settings2 size={18} aria-hidden />
            Einstellungen
          </button>
          <Link
            to={`/plan/${plan.id}/einkauf`}
            className="flex min-h-11 items-center gap-2 rounded-full bg-surface-2 px-4 font-medium hover:bg-border"
          >
            <ShoppingCart size={18} aria-hidden />
            Einkaufsliste
          </Link>
        </div>
      </header>

      {/* Narrow: one day at a time with day tabs. */}
      <div className="md:hidden" data-view="narrow">
        <div role="tablist" aria-label="Tag" className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1" data-scroll-x>
          {plan.days.map((d) => (
            <button
              key={d}
              type="button"
              role="tab"
              aria-selected={d === shownDay}
              aria-label={DAY_LONG[d]}
              onClick={() => setDay(d)}
              className={`flex min-h-14 min-w-14 shrink-0 flex-col items-center justify-center rounded-2xl px-3 text-sm font-semibold ${
                d === shownDay ? 'bg-accent text-accent-contrast' : 'bg-surface-2'
              }`}
            >
              {DAY_SHORT[d]}
              <span className={`text-xs font-normal ${d === shownDay ? '' : 'text-muted'}`}>{countFor(d) || '–'}</span>
            </button>
          ))}
        </div>
        {column(shownDay)}
      </div>

      {/* Wide: days side by side, scrolls sideways when they do not fit. */}
      <div className="hidden snap-x gap-3 overflow-x-auto pb-2 md:flex" data-scroll-x>
        {plan.days.map((d) => (
          <div key={d} className="w-52 shrink-0 snap-start xl:w-auto xl:min-w-0 xl:flex-1 xl:shrink">
            {column(d)}
          </div>
        ))}
      </div>

      {adding && (
        <RecipePicker
          title={`${DAY_LONG[adding.day]}, ${MEAL_LABEL[adding.meal]}`}
          suggest={adding.meal === 'fruehstueck' ? 'breakfast' : undefined}
          onClose={() => setAdding(null)}
          onPick={(r) => {
            void addEntry(plan.id, adding.day, adding.meal, r.id, plan.servings);
            setAdding(null);
          }}
        />
      )}
      {editing && recipes.get(editing.recipeId) && (
        <EntrySheet
          entry={entries.find((e) => e.id === editing.id) ?? editing}
          isFirst={bySlot.get(`${editing.day}|${editing.meal}`)?.[0]?.id === editing.id}
          recipe={recipes.get(editing.recipeId)!}
          onClose={() => setEditing(null)}
        />
      )}
      {dialog === 'generate' && <GenerateDialog plan={plan} entries={entries} onClose={() => setDialog(null)} />}
      {dialog === 'settings' && <PlanSettings plan={plan} onClose={() => setDialog(null)} />}
    </Page>
  );
}

function DayColumn({
  day,
  meals,
  bySlot,
  recipes,
  onAdd,
  onEdit,
}: {
  day: number;
  meals: Meal[];
  bySlot: Map<string, PlanEntry[]>;
  recipes: Map<number, Recipe>;
  onAdd: (meal: Meal) => void;
  onEdit: (e: PlanEntry) => void;
}) {
  return (
    <section aria-label={DAY_LONG[day]} className="flex flex-col gap-3">
      <h2 className="hidden text-lg font-semibold md:block">{DAY_LONG[day]}</h2>
      {meals.map((meal) => (
        <div key={meal} className="rounded-2xl bg-surface p-3">
          <h3 className="mb-2 text-sm font-semibold text-muted">{MEAL_LABEL[meal]}</h3>
          <ul className="flex flex-col gap-1.5">
            {bySlot.get(`${day}|${meal}`)?.map((e) => {
              const r = recipes.get(e.recipeId)!;
              return (
                <li key={e.id} className="flex items-stretch overflow-hidden rounded-xl bg-surface-2">
                  <span aria-hidden className="w-1.5 shrink-0" style={{ background: categoryColor(r.category) }} />
                  <Link to={`/rezept/${r.id}?portionen=${e.servings}`} className="flex min-h-12 min-w-0 flex-1 flex-col justify-center py-1.5 pl-3">
                    <span className="line-clamp-3 text-sm leading-snug font-medium" title={r.title}>{r.title}</span>
                    <span className="text-xs text-muted">
                      {e.servings} {e.servings === 1 ? 'Portion' : 'Portionen'}
                    </span>
                  </Link>
                  <button
                    type="button"
                    aria-label={`${r.title} bearbeiten`}
                    onClick={() => onEdit(e)}
                    className="grid w-11 shrink-0 place-items-center text-muted hover:text-text"
                  >
                    <MoreVertical size={18} aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            onClick={() => onAdd(meal)}
            aria-label={`Rezept zu ${DAY_LONG[day]} ${MEAL_LABEL[meal]} hinzufügen`}
            className="mt-1.5 flex min-h-11 w-full items-center justify-center gap-1 rounded-xl text-sm text-muted hover:bg-surface-2 hover:text-text"
          >
            <Plus size={16} aria-hidden />
            Rezept
          </button>
        </div>
      ))}
    </section>
  );
}

function EntrySheet({ entry, isFirst, recipe, onClose }: { entry: PlanEntry; isFirst: boolean; recipe: Recipe; onClose: () => void }) {
  return (
    <Sheet title={recipe.title} onClose={onClose}>
      <p className="mb-4 text-sm text-muted">
        {DAY_LONG[entry.day]}, {MEAL_LABEL[entry.meal]}
      </p>
      <div className="mb-4 flex items-center justify-between gap-3">
        <span>Portionen</span>
        <ServingsStepper value={entry.servings} onChange={(n) => void setEntryServings(entry.id, n)} />
      </div>
      <div className="flex flex-col gap-1">
        <Link to={`/rezept/${recipe.id}?portionen=${entry.servings}`} className="flex min-h-12 items-center gap-3 rounded-xl px-2 hover:bg-surface-2">
          <BookOpen size={18} aria-hidden />
          Rezept öffnen
        </Link>
        <button
          type="button"
          onClick={() => void moveEntryUp(entry)}
          disabled={isFirst}
          className="flex min-h-12 items-center gap-3 rounded-xl px-2 text-left hover:bg-surface-2 disabled:opacity-30"
        >
          <ArrowUp size={18} aria-hidden />
          Nach oben
        </button>
        <button
          type="button"
          onClick={() => {
            void removeEntry(entry.id);
            onClose();
          }}
          className="flex min-h-12 items-center gap-3 rounded-xl px-2 text-left text-danger hover:bg-surface-2"
        >
          <Trash2 size={18} aria-hidden />
          Aus dem Plan entfernen
        </button>
      </div>
    </Sheet>
  );
}
