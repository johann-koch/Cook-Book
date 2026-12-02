import { InstallHint } from '../pwa/InstallHint';
import { HardDrive, Settings } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { db } from '../db/db';
import { Empty, Page, RecipeRow } from '../ui/ui';
import { NewPlanButton, PlanCard, usePlanCounts } from '../plans/PlansPage';

export function LibraryPage() {
  const cookbooks = useLiveQuery(async () => (await db.cookbooks.toArray()).sort((a, b) => a.title.localeCompare(b.title, 'de')), []);
  const counts = useLiveQuery(async () => {
    const map = new Map<number, number>();
    await db.recipes.each((r) => r.cookbookId !== undefined && map.set(r.cookbookId, (map.get(r.cookbookId) ?? 0) + 1));
    return map;
  }, []);
  const plans = useLiveQuery(() => db.plans.orderBy('createdAt').reverse().toArray(), []);
  const planCounts = usePlanCounts();
  const recent = useLiveQuery(() => db.recipes.orderBy('createdAt').reverse().limit(6).toArray(), []);

  return (
    <Page>
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">Bibliothek</h1>
        <Link to="/einstellungen" aria-label="Einstellungen" className="grid size-12 shrink-0 place-items-center rounded-full text-muted hover:bg-surface hover:text-text md:hidden">
          <Settings size={22} aria-hidden />
        </Link>
      </div>
      <InstallHint />

      <section aria-labelledby="h-books" className="mb-10">
        <h2 id="h-books" className="mb-3 text-xl font-semibold">
          Kochbücher
        </h2>
        {cookbooks?.length === 0 && <Empty>Noch keine Kochbücher.</Empty>}
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-4 sm:grid-cols-[repeat(auto-fill,minmax(10rem,1fr))]">
          {cookbooks?.map((b) => (
            <li key={b.id}>
              <Link to={`/kochbuch/${b.id}`} className="group flex flex-col gap-2 rounded-xl">
                <span
                  className="flex aspect-square items-end rounded-xl p-3 text-lg leading-tight font-bold text-black/80 shadow-lg transition-transform group-hover:scale-[1.02]"
                  style={{ background: `linear-gradient(140deg, ${b.color}, ${b.color}99)` }}
                >
                  {b.title}
                </span>
                <span className="flex flex-col">
                  <span className="truncate font-medium">{b.title}</span>
                  <span className="text-sm text-muted">{counts?.get(b.id) ?? 0} Rezepte</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="h-plans" className="mb-10">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="h-plans" className="text-xl font-semibold">
            Wochenpläne
          </h2>
          <NewPlanButton />
        </div>
        {plans?.length === 0 && <Empty>Noch kein Wochenplan.</Empty>}
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-4 sm:grid-cols-[repeat(auto-fill,minmax(10rem,1fr))]">
          {plans?.map((p) => <PlanCard key={p.id} plan={p} count={planCounts?.get(p.id) ?? 0} />)}
        </ul>
      </section>

      <section aria-labelledby="h-recent">
        <h2 id="h-recent" className="mb-2 text-xl font-semibold">
          Zuletzt hinzugefügt
        </h2>
        <ul className="grid gap-1 lg:grid-cols-2">{recent?.map((r) => <RecipeRow key={r.id} recipe={r} />)}</ul>
      </section>

      <Link to="/daten" className="mt-10 flex min-h-12 items-center gap-3 rounded-xl px-3 text-muted hover:bg-surface hover:text-text">
        <HardDrive size={20} aria-hidden />
        Daten & Sicherung
      </Link>
    </Page>
  );
}
