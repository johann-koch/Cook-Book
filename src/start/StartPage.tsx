import type { ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { CalendarDays, ChefHat, ChevronRight, Pin, PlusCircle, Settings, ShoppingCart } from 'lucide-react';
import { DAY_LONG, MEAL_LABEL, MEALS, db, totalMinutes, type PlanEntry, type Recipe, type WeekPlan } from '../db/db';
import { formatMinutes } from '../recipes/format';
import { daysSummary } from '../plans/days';
import { planColor, textOn } from '../ui/colors';
import { CookbookTile, TILE_GRID } from '../library/CookbookTile';
import { currentPlan, upcomingDays, weekday } from '../plans/current';
import { NewPlanButton } from '../plans/PlansPage';
import { InstallHint } from '../pwa/InstallHint';
import { Empty, Page, categoryColor } from '../ui/ui';

/** Days shown after today; the full week is one tap away. */
const NEXT_DAYS = 3;

export function StartPage() {
  const plans = useLiveQuery(() => db.plans.toArray(), []);
  const plan = plans && currentPlan(plans);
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
  const color = planColor(plan);
  const ink = textOn(color);
  // Buttons on the colored band: a translucent layer of the text color keeps them visible on any cover color.
  const chip = ink === '#ffffff' ? 'bg-white/20 hover:bg-white/30' : 'bg-black/10 hover:bg-black/20';

  return (
    <>
      <div className="overflow-hidden rounded-3xl bg-surface shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-3 p-4 sm:p-5" style={{ background: `linear-gradient(120deg, ${color}, ${color}88)`, color: ink }}>
          <div className="flex min-w-0 items-center gap-3">
            <CalendarDays size={28} aria-hidden className="shrink-0 opacity-80" />
            <div className="min-w-0">
              <p className="text-sm font-medium opacity-80">Wochenplan · {daysSummary(plan.days)}</p>
              <h2 id="h-week" className="text-2xl leading-tight font-bold break-words">
                {plan.name}
              </h2>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to={`/plan/${plan.id}/einkauf`} className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold ${chip}`}>
              <ShoppingCart size={18} aria-hidden />
              Einkauf
            </Link>
            <Link to={otherPlans ? '/plaene' : `/plan/${plan.id}`} className={`inline-flex min-h-11 items-center gap-1 rounded-full px-4 text-sm font-semibold ${chip}`}>
              {otherPlans ? 'Alle Pläne' : 'Ganze Woche'}
              <ChevronRight size={16} aria-hidden />
            </Link>
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3">
            <h3 className="text-lg font-semibold">Heute, {DAY_LONG[today]}</h3>
            <span className="text-sm text-muted">{shortDate(0)}</span>
          </div>
          {!isCookingDay && (
            <>
              <p className="text-muted">Heute ist kein Kochtag in diesem Plan.</p>
              {days[0] !== undefined && <p className="text-sm text-muted">Weiter geht es am {DAY_LONG[days[0]]}.</p>}
            </>
          )}
          {isCookingDay && todayMeals.length === 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-muted">Für heute ist noch nichts geplant.</p>
              <Link to={`/plan/${plan.id}`} className="inline-flex min-h-11 items-center rounded-full bg-surface-2 px-4 text-sm font-medium hover:bg-border">
                Plan öffnen
              </Link>
            </div>
          )}
          <div className="flex flex-col gap-4">
            {todayMeals.map(({ meal, items }) => (
              <div key={meal}>
                <p className="mb-1 text-xs font-semibold tracking-wide text-muted uppercase">{MEAL_LABEL[meal]}</p>
                <ul className="flex flex-col gap-1">
                  {items.map(({ entry, recipe }) => (
                    <TodayItem key={entry.id} entry={entry} recipe={recipe} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>

      {next.length > 0 && (
        <ul className="mt-3 grid gap-3 sm:grid-cols-3">
          {next.map((day) => {
            const items = mealsOf(day).flatMap((m) => m.items);
            return (
              <li key={day} className="min-w-0 rounded-2xl bg-surface p-3">
                <div className="mb-1 flex items-baseline justify-between gap-2">
                  <h3 className="font-semibold">{DAY_LONG[day]}</h3>
                  <span className="text-xs text-muted">{shortDate((day - today + 7) % 7)}</span>
                </div>
                {items.length === 0 && <p className="py-2 text-sm text-muted">Noch nichts geplant</p>}
                <ul className="flex flex-col">
                  {items.map(({ entry, recipe }) => (
                    <li key={entry.id} className="min-w-0">
                      <Link to={`/rezept/${recipe.id}?portionen=${entry.servings}`} className="flex min-h-11 items-center gap-2 text-sm hover:text-accent">
                        <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: categoryColor(recipe.category) }} />
                        <span className="min-w-0 break-words">{recipe.title}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

/** "3. Dez." for today plus the given number of days. */
function shortDate(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
}

function TodayItem({ entry, recipe }: { entry: PlanEntry; recipe: Recipe }) {
  return (
    <li className="flex min-w-0 items-center gap-3">
      <Link to={`/rezept/${recipe.id}?portionen=${entry.servings}`} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-xl hover:text-accent">
        <span
          aria-hidden
          className="grid size-12 shrink-0 place-items-center rounded-xl text-lg font-bold text-black/70"
          style={{ background: categoryColor(recipe.category) }}
        >
          {recipe.title.charAt(0)}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="font-medium break-words">{recipe.title}</span>
          <span className="text-sm text-muted">
            {entry.servings} Portionen · {formatMinutes(totalMinutes(recipe))}
          </span>
        </span>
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
