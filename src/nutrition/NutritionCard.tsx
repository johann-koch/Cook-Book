import type { Nutrition } from '../db/db';
import { NUTRIENTS, formatNutrient } from './nutrition';

/** Values per serving; stays the same for any number of servings, only the total changes. */
export function NutritionCard({ nutrition, servings }: { nutrition: Nutrition; servings: number }) {
  const shown = NUTRIENTS.filter(({ key }) => nutrition[key] !== undefined);
  return (
    <section aria-labelledby="h-nutrition" className="mt-6 rounded-2xl bg-surface p-4">
      <h2 id="h-nutrition" className="text-lg font-semibold">
        Nährwerte pro Portion
      </h2>
      <p className="mb-3 text-sm text-muted">
        Geschätzt · {servings} {servings === 1 ? 'Portion' : 'Portionen'} zusammen {Math.round(nutrition.kcal * servings).toLocaleString('de-DE')} kcal
      </p>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
        {shown.map(({ key, label, unit }) => (
          <div key={key} className={`min-w-0 ${key === 'kcal' ? 'col-span-2' : ''}`}>
            <dt className="text-sm text-muted">{label}</dt>
            <dd className={key === 'kcal' ? 'text-2xl font-bold' : 'font-semibold'}>
              {formatNutrient(nutrition[key]!)} {unit}
            </dd>
          </div>
        ))}
      </dl>
      {nutrition.note && (
        <details className="mt-3 text-sm">
          <summary className="flex min-h-11 cursor-pointer items-center font-medium text-accent">Rechenweg</summary>
          <p className="text-muted">{nutrition.note}</p>
        </details>
      )}
    </section>
  );
}
