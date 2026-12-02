import { useState } from 'react';
import { X } from 'lucide-react';
import { CATEGORIES, CATEGORY_LABEL, MEALS, MEAL_LABEL, db, type Category, type Difficulty, type Meal, type PlanEntry, type WeekPlan } from '../db/db';
import { Sheet } from '../ui/Sheet';
import { categoryFromText } from '../recipes/categories';
import { applyGenerated } from './actions';
import { DEFAULT_OPTIONS, generatePlan, type GenerateOptions } from './generate';

const STORAGE_KEY = 'generate-options';

function loadOptions(): GenerateOptions {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<GenerateOptions> | null;
    const courses = { ...DEFAULT_OPTIONS.courses, ...saved?.courses };
    // Older versions stored German labels; map them to ids and drop unknown ones.
    for (const meal of MEALS) courses[meal] = courses[meal].map((c) => categoryFromText(c)).filter((c) => c !== undefined);
    return { ...DEFAULT_OPTIONS, ...saved, courses };
  } catch {
    return DEFAULT_OPTIONS;
  }
}

const TIME_CHOICES = [0, 30, 45, 60, 90];
const DIFFICULTY_CHOICES: [Difficulty, string][] = [
  [1, 'Nur einfach'],
  [2, 'Bis mittel'],
  [3, 'Alle'],
];

function Segmented<T extends string | number>({ label, value, choices, onChange }: { label: string; value: T; choices: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-sm text-muted">{label}</span>
      <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1 rounded-xl bg-bg p-1">
        {choices.map(([v, text]) => (
          <button
            key={String(v)}
            type="button"
            role="radio"
            aria-checked={v === value}
            onClick={() => onChange(v)}
            className={`min-h-11 flex-1 rounded-lg px-3 text-sm font-medium whitespace-nowrap ${v === value ? 'bg-accent text-accent-contrast' : 'text-muted hover:text-text'}`}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

export function GenerateDialog({ plan, entries, onClose }: { plan: WeekPlan; entries: PlanEntry[]; onClose: () => void }) {
  const [options, setOptions] = useState(loadOptions);
  const [result, setResult] = useState<{ added: number; missing: Category[] } | null>(null);
  const set = (patch: Partial<GenerateOptions>) => setOptions((o) => ({ ...o, ...patch }));
  const setCourses = (meal: Meal, courses: Category[]) => setOptions((o) => ({ ...o, courses: { ...o.courses, [meal]: courses } }));

  const run = async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(options));
    const recipes = await db.recipes.toArray();
    const visible = entries.filter((e) => plan.days.includes(e.day) && plan.meals.includes(e.meal));
    const r = generatePlan(plan, recipes, visible, options);
    await applyGenerated(plan.id, r.entries, r.replace);
    if (r.missing.length === 0) onClose();
    else setResult({ added: r.entries.length, missing: r.missing });
  };

  if (result)
    return (
      <Sheet
        title="Plan erstellt"
        onClose={onClose}
        footer={
          <button type="button" onClick={onClose} className="min-h-12 w-full rounded-full bg-accent font-semibold text-accent-contrast">
            Fertig
          </button>
        }
      >
        <p className="mb-2">{result.added} Rezepte eingetragen.</p>
        <p className="rounded-xl bg-amber-500/10 p-3 text-sm text-amber-100">
          Für {result.missing.map((c) => `„${CATEGORY_LABEL[c]}“`).join(', ')} gibt es keine passenden Rezepte. Diese Gänge sind leer geblieben.
        </p>
      </Sheet>
    );

  return (
    <Sheet
      title="Automatisch füllen"
      onClose={onClose}
      footer={
        <button
          type="button"
          onClick={() => void run()}
          className="min-h-12 w-full rounded-full bg-accent font-semibold text-accent-contrast hover:brightness-110"
        >
          {options.mode === 'all' ? 'Plan neu erstellen' : 'Leere Mahlzeiten füllen'}
        </button>
      }
    >
      <div className="flex flex-col gap-5">
        <Segmented
          label="Was soll gefüllt werden?"
          value={options.mode}
          choices={[
            ['empty', 'Nur leere'],
            ['all', 'Alles neu'],
          ]}
          onChange={(mode) => set({ mode })}
        />

        <div className="flex flex-col gap-3">
          <span className="text-sm text-muted">Gänge pro Mahlzeit</span>
          {MEALS.filter((m) => plan.meals.includes(m)).map((meal) => {
            const courses = options.courses[meal];
            return (
              <div key={meal} className="rounded-xl bg-bg p-3">
                <p className="mb-2 font-medium">{MEAL_LABEL[meal]}</p>
                <div className="flex flex-wrap gap-2">
                  {courses.map((c, i) => (
                    <button
                      key={`${c}-${i}`}
                      type="button"
                      aria-label={`${CATEGORY_LABEL[c]} bei ${MEAL_LABEL[meal]} entfernen`}
                      onClick={() => setCourses(meal, courses.filter((_, j) => j !== i))}
                      className="flex min-h-11 items-center gap-1.5 rounded-full bg-surface-2 pr-3 pl-4 text-sm font-medium hover:bg-border"
                    >
                      {CATEGORY_LABEL[c]}
                      <X size={16} aria-hidden className="text-muted" />
                    </button>
                  ))}
                  <select
                    aria-label={`Gang zu ${MEAL_LABEL[meal]} hinzufügen`}
                    value=""
                    onChange={(e) => e.target.value && setCourses(meal, [...courses, e.target.value as Category])}
                    className="min-h-11 rounded-full border border-dashed border-border bg-transparent px-4 text-sm text-muted"
                  >
                    <option value="">+ Gang</option>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {CATEGORY_LABEL[c]}
                      </option>
                    ))}
                  </select>
                </div>
                {courses.length === 0 && <p className="mt-2 text-sm text-muted">Bleibt leer.</p>}
              </div>
            );
          })}
        </div>

        <Segmented
          label="Maximale Zeit in Minuten"
          value={options.maxMinutes}
          choices={TIME_CHOICES.map((t) => [t, t ? String(t) : 'Egal'])}
          onChange={(maxMinutes) => set({ maxMinutes })}
        />
        <Segmented label="Schwierigkeit" value={options.maxDifficulty} choices={DIFFICULTY_CHOICES} onChange={(maxDifficulty) => set({ maxDifficulty })} />
      </div>
    </Sheet>
  );
}
