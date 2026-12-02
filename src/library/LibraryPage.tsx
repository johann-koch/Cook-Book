import { HardDrive, Plus, PlusCircle, Settings } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useNavigate } from 'react-router-dom';
import { db } from '../db/db';
import { cookbookCounts, createCookbook } from '../db/actions';
import { Empty, Page, RecipeRow } from '../ui/ui';
import { NewPlanButton, PlanCard, usePlanCounts } from '../plans/PlansPage';
import { CookbookTile, FavoritesTile, TILE_GRID } from './CookbookTile';

export function LibraryPage() {
  const cookbooks = useLiveQuery(async () => (await db.cookbooks.toArray()).sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || a.title.localeCompare(b.title, 'de')), []);
  const counts = useLiveQuery(cookbookCounts, []);
  const plans = useLiveQuery(() => db.plans.orderBy('createdAt').reverse().toArray(), []);
  const planCounts = usePlanCounts();
  const favorites = useLiveQuery(() => db.recipes.filter((r) => !!r.favorite).count(), []);
  const recent = useLiveQuery(() => db.recipes.orderBy('createdAt').reverse().limit(6).toArray(), []);

  return (
    <Page>
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">Bibliothek</h1>
        <div className="flex shrink-0 md:hidden">
          <Link to="/neu" aria-label="Rezept hinzufügen" className="grid size-12 place-items-center rounded-full text-muted hover:bg-surface hover:text-text">
            <PlusCircle size={22} aria-hidden />
          </Link>
          <Link to="/einstellungen" aria-label="Einstellungen" className="grid size-12 place-items-center rounded-full text-muted hover:bg-surface hover:text-text">
            <Settings size={22} aria-hidden />
          </Link>
        </div>
      </div>

      <section aria-labelledby="h-books" className="mb-10">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="h-books" className="text-xl font-semibold">
            Kochbücher
          </h2>
          <NewCookbookButton />
        </div>
        <ul className={TILE_GRID}>
          <li>
            <FavoritesTile count={favorites ?? 0} />
          </li>
          {cookbooks?.map((b) => (
            <li key={b.id}>
              <CookbookTile book={b} count={counts?.get(b.id) ?? 0} />
            </li>
          ))}
        </ul>
        {cookbooks?.length === 0 && <p className="mt-3 text-muted">Noch keine eigenen Kochbücher.</p>}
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

/** Creates an empty cookbook and opens it with its settings, like a new playlist. */
export function NewCookbookButton({ className = '' }: { className?: string }) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={async () => navigate(`/kochbuch/${await createCookbook('Neues Kochbuch')}?bearbeiten=1`)}
      className={`flex min-h-11 items-center gap-2 rounded-full bg-surface-2 px-4 text-sm font-medium hover:bg-border ${className}`}
    >
      <Plus size={18} aria-hidden />
      Neues Kochbuch
    </button>
  );
}
