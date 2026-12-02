import { pickDay } from './days';
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import { DAY_SHORT, DAY_LONG, MEALS, MEAL_LABEL, db, type Meal, type Recipe } from '../db/db';
import { Sheet } from '../ui/Sheet';
import { fieldClass } from '../ui/CookbookPicker';
import { addEntry, createPlan } from './actions';

/** "Add to playlist": choose plan, day and meal for a recipe. */
export function AddToPlan({ recipe, servings, onClose }: { recipe: Recipe; servings: number; onClose: () => void }) {
  const navigate = useNavigate();
  const plans = useLiveQuery(() => db.plans.orderBy('createdAt').reverse().toArray(), []);
  const [planId, setPlanId] = useState<number | null>(null);
  const [day, setDay] = useState((new Date().getDay() + 6) % 7);
  const [meal, setMeal] = useState<Meal>(recipe.category === 'breakfast' ? 'fruehstueck' : 'abend');
  const [done, setDone] = useState(false);

  const plan = plans?.find((p) => p.id === planId) ?? plans?.[0];
  const meals = MEALS.filter((m) => plan?.meals.includes(m));
  const shownDay = plan ? pickDay(plan.days, day) : day;
  const shownMeal = meals.includes(meal) ? meal : meals[0];

  const add = async () => {
    if (!plan || !shownMeal) return;
    await addEntry(plan.id, shownDay, shownMeal, recipe.id, servings);
    setDone(true);
  };

  if (plans?.length === 0)
    return (
      <Sheet title="Zum Wochenplan hinzufügen" onClose={onClose}>
        <p className="mb-4 text-muted">Es gibt noch keinen Wochenplan.</p>
        <button
          type="button"
          onClick={async () => setPlanId(await createPlan())}
          className="min-h-12 w-full rounded-full bg-accent font-semibold text-accent-contrast"
        >
          Wochenplan anlegen
        </button>
      </Sheet>
    );
  if (!plan) return null;

  if (done)
    return (
      <Sheet
        title="Hinzugefügt"
        onClose={onClose}
        footer={
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="min-h-12 flex-1 rounded-full bg-surface-2 font-medium">
              Fertig
            </button>
            <button
              type="button"
              onClick={() => navigate(`/plan/${plan.id}`)}
              className="min-h-12 flex-1 rounded-full bg-accent font-semibold text-accent-contrast"
            >
              Plan öffnen
            </button>
          </div>
        }
      >
        <p className="flex items-center gap-2">
          <Check size={20} aria-hidden className="text-accent" />
          {recipe.title} steht am {DAY_LONG[shownDay]} ({MEAL_LABEL[shownMeal!]}) in „{plan.name}“.
        </p>
      </Sheet>
    );

  return (
    <Sheet
      title="Zum Wochenplan hinzufügen"
      onClose={onClose}
      footer={
        <button type="button" onClick={() => void add()} className="min-h-12 w-full rounded-full bg-accent font-semibold text-accent-contrast">
          Hinzufügen
        </button>
      }
    >
      <div className="flex flex-col gap-5">
        <label className="flex flex-col gap-1">
          <span className="text-sm text-muted">Wochenplan</span>
          <select value={plan.id} onChange={(e) => setPlanId(Number(e.target.value))} className={`${fieldClass} bg-bg`}>
            {plans?.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-col gap-1">
          <span className="text-sm text-muted">Tag</span>
          <div role="radiogroup" aria-label="Tag" className="grid grid-cols-4 gap-1 sm:grid-cols-7">
            {plan.days.map((d) => (
              <button
                key={d}
                type="button"
                role="radio"
                aria-checked={d === shownDay}
                aria-label={DAY_LONG[d]}
                onClick={() => setDay(d)}
                className={`min-h-11 rounded-lg text-sm font-medium ${d === shownDay ? 'bg-accent text-accent-contrast' : 'bg-surface-2 hover:bg-border'}`}
              >
                {DAY_SHORT[d]}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-sm text-muted">Mahlzeit</span>
          <div role="radiogroup" aria-label="Mahlzeit" className="grid grid-cols-3 gap-1">
            {meals.map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={m === shownMeal}
                onClick={() => setMeal(m)}
                className={`min-h-11 rounded-lg text-sm font-medium ${m === shownMeal ? 'bg-accent text-accent-contrast' : 'bg-surface-2 hover:bg-border'}`}
              >
                {MEAL_LABEL[m]}
              </button>
            ))}
          </div>
        </div>
        <p className="text-sm text-muted">Mit {servings} Portionen.</p>
      </div>
    </Sheet>
  );
}
