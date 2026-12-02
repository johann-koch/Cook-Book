import type { ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { CalendarDays, ChefHat, ChevronRight, Heart, Pin, PlusCircle, Settings, ShoppingCart } from 'lucide-react';
import { DAY_LONG, MEAL_LABEL, MEALS, db, type PlanEntry, type Recipe, type WeekPlan } from '../db/db';
import { CookbookTile, TILE_GRID } from '../library/CookbookTile';
import { currentPlan, upcomingDays, weekday } from '../plans/current';
import { NewPlanButton } from '../plans/PlansPage';
import { InstallHint } from '../pwa/InstallHint';
import { Empty, Page, RecipeRow } from '../ui/ui';

const MAX_FAVORITES = 6;
/** Days shown after today; the full week is one tap away. */
const NEXT_DAYS = 3;

export function StartPage() {
  const plans = useLiveQuery(() => db.plans.toArray(), []);
  const plan = plans && currentPlan(plans);
  const favorites = useLiveQuery(async () => (await db.recipes.filter((r) => !!r.favorite).toArray()).sort((a, b) => a.title.localeCompare(b.title, 'de')), []);
  const pinned = useLiveQuery(async () => {
    const books = (await db.cookbooks.filter((b) => !!b.pinned).toArray()).sort((a, b) => a.title.localeCompare(b.title, 'de'));
    const counts = await Promise.all(books.map((b) => db.recipes.where('cookbookIds').equals(b.id).count()));
    return books.map((book, i) => ({ book, count: counts[i]! }));
  }, []);
  const today = new Date();

  return (
    <Page>
      <div className="mb-6 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-muted">Heute</p>
          <h1 className="text-3xl font-bold tracking-tight">{today.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}</h1>
        </div>
        <div className="flex shrink-0 md:hidden">
          <Link to="/neu" aria-label="Rezept hinzufügen" className="grid size-12 place-items-center rounded-full text-muted hover:bg-surface hover:text-text">
            <PlusCircle size={22} aria-hidden />
          </Link>
          <Link to="/einstellungen" aria-label="Einstellungen" className="grid size-12 place-items-center rounded-full text-muted hover:bg-surface hover:text-text">
            <Settings size={22} aria-hidden />
          </Link>
        </div>
      </div>
      <InstallHint />

      <section aria-labelledby="h-week" className="mb-10">
        {plans && !plan && (
          <>
            <h2 id="h-week" className="mb-3 text-xl font-semibold">
              Wochenplan
            </h2>
            <Empty>Noch kein Wochenplan. Leg einen an und plane, was du diese Woche kochst.</Empty>
            <div className="mt-3">
              <NewPlanButton />
            </div>
          </>
        )}
        {plan && <WeekOverview plan={plan} today={weekday(today)} otherPlans={plans!.length > 1} />}
      </section>

      <section aria-labelledby="h-favorites" className="mb-10">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 id="h-favorites" className="flex items-center gap-2 text-xl font-semibold">
            <Heart size={20} aria-hidden className="text-accent" />
            Favoriten
          </h2>
          {favorites && favorites.length > MAX_FAVORITES && <MoreLink to="/favoriten">Alle {favorites.length}</MoreLink>}
        </div>
        {favorites?.length === 0 && <Empty>Noch keine Favoriten. Im Rezept auf das Herz tippen.</Empty>}
        <ul className="grid gap-1 lg:grid-cols-2">{favorites?.slice(0, MAX_FAVORITES).map((r) => <RecipeRow key={r.id} recipe={r} />)}</ul>
      </section>

      <section aria-labelledby="h-pinned">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="h-pinned" className="flex items-center gap-2 text-xl font-semibold">
            <Pin size={20} aria-hidden className="text-accent" />
            Angepinnte Kochbücher
          </h2>
          <MoreLink to="/bibliothek">Bibliothek</MoreLink>
        </div>
        {pinned?.length === 0 && <Empty>Noch nichts angepinnt. Im Kochbuch auf „Auf Startseite anpinnen“ tippen.</Empty>}
        <ul className={TILE_GRID}>
          {pinned?.map(({ book, count }) => (
            <li key={book.id}>
              <CookbookTile book={book} count={count} />
            </li>
          ))}
        </ul>
      </section>
    </Page>
  );
}

function WeekOverview({ plan, today, otherPlans }: { plan: WeekPlan; today: number; otherPlans: boolean }) {
  const data = useLiveQuery(async () => {
    const entries = await db.planEntries.where('planId').equals(plan.id).toArray();
    const recipes = await db.recipes.bulkGet([...new Set(entries.map((e) => e.recipeId))]);
    return { entries, recipes: new Map(recipes.filter((r): r is Recipe => !!r).map((r) => [r.id, r])) };
  }, [plan.id]);
  if (!data) return null;

  const days = upcomingDays(plan.days, today);
  const isCookingDay = days[0] === today;
  const next = (isCookingDay ? days.slice(1) : days).slice(0, NEXT_DAYS);
  const mealsOf = (day: number) =>
    MEALS.filter((m) => plan.meals.includes(m))
      .map((meal) => ({
        meal,
        items: data.entries
          .filter((e) => e.day === day && e.meal === meal && data.recipes.has(e.recipeId))
          .sort((a, b) => a.order - b.order)
          .map((entry) => ({ entry, recipe: data.recipes.get(entry.recipeId)! })),
      }))
      .filter((m) => m.items.length > 0);
  const todayMeals = isCookingDay ? mealsOf(today) : [];

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="h-week" className="flex min-w-0 items-center gap-2 text-xl font-semibold">
          <CalendarDays size={20} aria-hidden className="shrink-0 text-accent" />
          <span className="truncate">{plan.name}</span>
        </h2>
        <div className="flex flex-wrap gap-1">
          <MoreLink to={`/plan/${plan.id}/einkauf`} icon={<ShoppingCart size={16} aria-hidden />}>
            Einkauf
          </MoreLink>
          <MoreLink to={otherPlans ? '/plaene' : `/plan/${plan.id}`}>{otherPlans ? 'Alle Pläne' : 'Ganze Woche'}</MoreLink>
        </div>
      </div>

      <div className="rounded-2xl bg-surface p-4">
        <h3 className="mb-2 font-semibold">Heute, {DAY_LONG[today]}</h3>
        {!isCookingDay && <p className="text-muted">Heute ist kein Kochtag in diesem Plan.</p>}
        {isCookingDay && todayMeals.length === 0 && (
          <p className="text-muted">
            Für heute ist noch nichts geplant.{' '}
            <Link to={`/plan/${plan.id}`} className="font-medium text-accent hover:underline">
              Plan öffnen
            </Link>
          </p>
        )}
        <ul className="flex flex-col gap-3">
          {todayMeals.map(({ meal, items }) => (
            <li key={meal}>
              <p className="text-sm text-muted">{MEAL_LABEL[meal]}</p>
              <ul className="flex flex-col gap-1">
                {items.map(({ entry, recipe }) => (
                  <TodayItem key={entry.id} entry={entry} recipe={recipe} />
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>

      {next.length > 0 && (
        <ul className="mt-3 grid gap-2 sm:grid-cols-3">
          {next.map((day) => {
            const meals = mealsOf(day);
            return (
              <li key={day} className="min-w-0 rounded-2xl border border-border p-3">
                <h3 className="mb-1 font-semibold">{DAY_LONG[day]}</h3>
                {meals.length === 0 && <p className="text-sm text-muted">Noch nichts geplant</p>}
                <ul className="flex flex-col gap-1 text-sm">
                  {meals.flatMap(({ items }) =>
                    items.map(({ entry, recipe }) => (
                      <li key={entry.id} className="min-w-0">
                        <Link to={`/rezept/${recipe.id}?portionen=${entry.servings}`} className="flex min-h-11 items-center break-words hover:text-accent">
                          {recipe.title}
                        </Link>
                      </li>
                    )),
                  )}
                </ul>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function TodayItem({ entry, recipe }: { entry: PlanEntry; recipe: Recipe }) {
  return (
    <li className="flex items-center gap-2">
      <Link to={`/rezept/${recipe.id}?portionen=${entry.servings}`} className="flex min-h-11 min-w-0 flex-1 flex-col justify-center hover:text-accent">
        <span className="font-medium break-words">{recipe.title}</span>
        <span className="text-sm text-muted">{entry.servings} Portionen</span>
      </Link>
      <Link
        to={`/rezept/${recipe.id}/kochen?portionen=${entry.servings}`}
        className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-accent px-4 text-sm font-semibold text-accent-contrast hover:brightness-110"
      >
        <ChefHat size={18} aria-hidden />
        Kochen
      </Link>
    </li>
  );
}

function MoreLink({ to, children, icon }: { to: string; children: ReactNode; icon?: ReactNode }) {
  return (
    <Link to={to} className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-sm font-medium text-accent hover:bg-surface">
      {icon}
      {children}
      {!icon && <ChevronRight size={16} aria-hidden />}
    </Link>
  );
}
