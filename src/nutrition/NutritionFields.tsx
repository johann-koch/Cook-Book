import { TriangleAlert } from 'lucide-react';
import { parseNumber } from '../import/parse';
import { fieldClass } from '../ui/CookbookPicker';
import type { Draft } from '../recipes/draft';
import { NUTRIENTS, checkNutrition } from './nutrition';

type Values = Draft['nutrition'];

/** Editor fields for nutrition per serving, with a live plausibility hint. */
export function NutritionFields({ value, onChange }: { value: Values; onChange: (patch: Partial<Values>) => void }) {
  const [kcal, protein, carbs, fat] = (['kcal', 'protein', 'carbs', 'fat'] as const).map((k) => parseNumber(value[k]));
  const problems =
    kcal !== undefined && protein !== undefined && carbs !== undefined && fat !== undefined
      ? checkNutrition({ kcal, protein, carbs, fat, sugar: parseNumber(value.sugar), fiber: parseNumber(value.fiber), salt: parseNumber(value.salt) })
      : [];

  return (
    <>
      <p className="-mt-2 text-sm text-muted">Werte für eine Portion. Leer lassen, wenn unbekannt.</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {NUTRIENTS.map(({ key, label, unit }) => (
          <label key={key} className="flex min-w-0 flex-col gap-1">
            <span className="truncate text-sm text-muted">
              {label} ({unit})
            </span>
            <input value={value[key]} onChange={(e) => onChange({ [key]: e.target.value })} inputMode="decimal" className={fieldClass} />
          </label>
        ))}
      </div>
      <label className="flex flex-col gap-1">
        <span className="text-sm text-muted">Rechenweg oder Quelle</span>
        <textarea value={value.note} onChange={(e) => onChange({ note: e.target.value })} rows={2} className={`${fieldClass} py-3`} />
      </label>
      {problems.length > 0 && (
        <p role="status" className="flex gap-2 rounded-xl bg-surface p-3 text-sm">
          <TriangleAlert size={18} aria-hidden className="mt-0.5 shrink-0 text-accent" />
          <span>Bitte prüfen: {problems.join(' ')}</span>
        </p>
      )}
    </>
  );
}
