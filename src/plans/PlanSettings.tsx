import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Copy, Eraser, Minus, Plus, Trash2 } from 'lucide-react';
import { MEALS, MEAL_LABEL, type WeekPlan } from '../db/db';
import { ServingsStepper } from '../recipes/RecipePage';
import { fieldClass } from '../ui/CookbookPicker';
import { Sheet } from '../ui/Sheet';
import { clearPlan, deletePlan, duplicatePlan, updatePlan } from './actions';

export function PlanSettings({ plan, onClose }: { plan: WeekPlan; onClose: () => void }) {
  const navigate = useNavigate();
  const [name, setName] = useState(plan.name);
  const [confirm, setConfirm] = useState<'clear' | 'delete' | null>(null);

  const saveName = () => {
    const n = name.trim();
    if (n && n !== plan.name) void updatePlan(plan.id, { name: n });
    else setName(plan.name);
  };

  return (
    <Sheet title="Einstellungen" onClose={() => (saveName(), onClose())}>
      <div className="flex flex-col gap-5">
        <label className="flex flex-col gap-1">
          <span className="text-sm text-muted">Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} onBlur={saveName} className={`${fieldClass} bg-bg`} />
        </label>

        <div className="flex items-center justify-between gap-3">
          <span>Tage</span>
          <div className="flex items-center rounded-full bg-surface-2" role="group" aria-label="Tage">
            <button
              type="button"
              aria-label="Weniger Tage"
              disabled={plan.days <= 1}
              onClick={() => void updatePlan(plan.id, { days: plan.days - 1 })}
              className="grid size-11 place-items-center rounded-full disabled:opacity-30"
            >
              <Minus size={18} aria-hidden />
            </button>
            <span className="min-w-[5.5rem] text-center text-sm tabular-nums">
              {plan.days} {plan.days === 1 ? 'Tag' : 'Tage'}
            </span>
            <button
              type="button"
              aria-label="Mehr Tage"
              disabled={plan.days >= 7}
              onClick={() => void updatePlan(plan.id, { days: plan.days + 1 })}
              className="grid size-11 place-items-center rounded-full disabled:opacity-30"
            >
              <Plus size={18} aria-hidden />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span>Personen</span>
          <ServingsStepper value={plan.servings} onChange={(servings) => void updatePlan(plan.id, { servings })} />
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-sm text-muted">Mahlzeiten</span>
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-bg p-1">
            {MEALS.map((m) => {
              const on = plan.meals.includes(m);
              return (
                <button
                  key={m}
                  type="button"
                  aria-pressed={on}
                  disabled={on && plan.meals.length === 1}
                  onClick={() => void updatePlan(plan.id, { meals: MEALS.filter((x) => (x === m ? !on : plan.meals.includes(x))) })}
                  className={`min-h-11 rounded-lg text-sm font-medium ${on ? 'bg-accent text-accent-contrast' : 'text-muted hover:text-text'}`}
                >
                  {MEAL_LABEL[m]}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted">Neue Rezepte bekommen die Personenzahl als Portionen. Ausgeblendete Tage und Mahlzeiten behalten ihre Rezepte.</p>
        </div>

        <div className="flex flex-col gap-1 border-t border-border pt-3">
          <button
            type="button"
            onClick={async () => {
              const id = await duplicatePlan(plan.id);
              onClose();
              navigate(`/plan/${id}`);
            }}
            className="flex min-h-12 items-center gap-3 rounded-xl px-2 text-left hover:bg-surface-2"
          >
            <Copy size={18} aria-hidden />
            Duplizieren
          </button>
          <ConfirmButton
            icon={<Eraser size={18} aria-hidden />}
            label="Alle Rezepte entfernen"
            confirmLabel="Wirklich alle entfernen"
            active={confirm === 'clear'}
            onAsk={() => setConfirm('clear')}
            onConfirm={async () => {
              await clearPlan(plan.id);
              setConfirm(null);
              onClose();
            }}
          />
          <ConfirmButton
            icon={<Trash2 size={18} aria-hidden />}
            label="Plan löschen"
            confirmLabel="Wirklich löschen"
            active={confirm === 'delete'}
            onAsk={() => setConfirm('delete')}
            onConfirm={async () => {
              await deletePlan(plan.id);
              onClose();
              navigate('/plaene', { replace: true });
            }}
          />
        </div>
      </div>
    </Sheet>
  );
}

function ConfirmButton({
  icon,
  label,
  confirmLabel,
  active,
  onAsk,
  onConfirm,
}: {
  icon: ReactNode;
  label: string;
  confirmLabel: string;
  active: boolean;
  onAsk: () => void;
  onConfirm: () => void;
}) {
  return (
    <button
      type="button"
      onClick={active ? onConfirm : onAsk}
      className={`flex min-h-12 items-center gap-3 rounded-xl px-2 text-left ${active ? 'bg-red-600 font-semibold text-white' : 'text-red-300 hover:bg-surface-2'}`}
    >
      {icon}
      {active ? confirmLabel : label}
    </button>
  );
}
