import { daysSummary } from './days';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarDays, Plus } from 'lucide-react';
import { db, type WeekPlan } from '../db/db';
import { Empty, Page, recipeCount } from '../ui/ui';
import { createPlan } from './actions';

export function usePlanCounts() {
  return useLiveQuery(async () => {
    const map = new Map<number, number>();
    await db.planEntries.each((e) => map.set(e.planId, (map.get(e.planId) ?? 0) + 1));
    return map;
  }, []);
}

export function PlanCard({ plan, count }: { plan: WeekPlan; count: number }) {
  return (
    <li>
      <Link to={`/plan/${plan.id}`} className="group flex flex-col gap-2 rounded-xl">
        <span className="flex aspect-square flex-col justify-between rounded-xl bg-gradient-to-br from-[#3d5a80] to-[#1f2f45] p-3 shadow-lg transition-transform group-hover:scale-[1.02]">
          <CalendarDays size={28} aria-hidden className="text-white/80" />
          <span className="text-lg leading-tight font-bold text-white">{plan.name}</span>
        </span>
        <span className="flex flex-col">
          <span className="truncate font-medium">{plan.name}</span>
          <span className="text-sm text-muted">
            {daysSummary(plan.days)} · {recipeCount(count)}
          </span>
        </span>
      </Link>
    </li>
  );
}

export function NewPlanButton({ className = '' }: { className?: string }) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={async () => navigate(`/plan/${await createPlan()}`)}
      className={`flex min-h-11 items-center gap-2 rounded-full bg-surface-2 px-4 text-sm font-medium hover:bg-border ${className}`}
    >
      <Plus size={18} aria-hidden />
      Neuer Wochenplan
    </button>
  );
}

export function PlansPage() {
  const plans = useLiveQuery(() => db.plans.orderBy('createdAt').reverse().toArray(), []);
  const counts = usePlanCounts();
  return (
    <Page>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">Wochenpläne</h1>
        <NewPlanButton />
      </div>
      {plans?.length === 0 && <Empty>Noch kein Wochenplan. Lege einen an und fülle ihn von Hand oder automatisch.</Empty>}
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-4 sm:grid-cols-[repeat(auto-fill,minmax(10rem,1fr))]">
        {plans?.map((p) => <PlanCard key={p.id} plan={p} count={counts?.get(p.id) ?? 0} />)}
      </ul>
    </Page>
  );
}
