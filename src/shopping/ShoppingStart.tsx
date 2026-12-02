import { useLiveQuery } from 'dexie-react-hooks';
import { Link, Navigate } from 'react-router-dom';
import { ChevronRight, ShoppingCart } from 'lucide-react';
import { db } from '../db/db';
import { daysSummary } from '../plans/days';
import { Empty, Page } from '../ui/ui';

/** Entry from the main navigation: straight to the list when there is one plan, otherwise pick the plan. */
export function ShoppingStart() {
  const plans = useLiveQuery(() => db.plans.orderBy('createdAt').reverse().toArray(), []);
  if (!plans) return null;
  if (plans.length === 1) return <Navigate to={`/plan/${plans[0]!.id}/einkauf`} replace />;
  return (
    <Page>
      <h1 className="mb-6 text-3xl font-bold tracking-tight">Einkauf</h1>
      {plans.length === 0 ? (
        <Empty>
          Die Einkaufsliste entsteht aus einem Wochenplan.{' '}
          <Link to="/plaene" className="text-accent underline">
            Wochenplan anlegen
          </Link>
        </Empty>
      ) : (
        <>
          <p className="mb-3 text-muted">Für welchen Wochenplan?</p>
          <ul className="grid gap-2">
            {plans.map((p) => (
              <li key={p.id}>
                <Link to={`/plan/${p.id}/einkauf`} className="flex min-h-14 items-center gap-3 rounded-xl bg-surface px-4 hover:bg-surface-2">
                  <ShoppingCart size={20} aria-hidden className="shrink-0 text-muted" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{p.name}</span>
                    <span className="block text-sm text-muted">{daysSummary(p.days)}</span>
                  </span>
                  <ChevronRight size={20} aria-hidden className="text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </Page>
  );
}
