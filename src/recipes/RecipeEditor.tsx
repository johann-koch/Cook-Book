import { useState, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowUp, Dumbbell, Plus, Trash2 } from 'lucide-react';
import { CATEGORIES, CATEGORY_LABEL, DIFFICULTY_LABEL, db, type Category, type Difficulty, type Recipe } from '../db/db';
import { addRecipes, deleteRecipe } from '../db/actions';
import { CookbookPicker, fieldClass, isChoiceValid, resolveCookbook, type CookbookChoice } from '../ui/CookbookPicker';
import { BackButton, Empty, Page } from '../ui/ui';
import { COACH_FIELDS, emptyDraft, emptyIngredient, emptyStep, fromDraft, toDraft, type CoachField, type Draft } from './draft';

const COACH_LABEL: Record<CoachField, string> = {
  technique: 'Technik',
  mistake: 'Häufiger Fehler',
  speed: 'Schneller werden',
  check: 'Woran man es erkennt',
};
import { UNITS, unitLabel } from '../i18n/labels';
import { rememberTags } from '../tags/tags';
import { TagPicker } from '../tags/TagPicker';
import { NutritionFields } from '../nutrition/NutritionFields';
import { PhotoField } from '../photos/PhotoViews';
import { savePhoto, type PhotoData } from '../photos/photos';
import { knownIngredientNames } from '../ingredients/known';

/** Same look as fieldClass, but the width is set per field. */
const rowField = `${fieldClass.replace('w-full ', '')} bg-bg px-3`;

export function RecipeEditorPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const recipe = useLiveQuery(async () => (id ? ((await db.recipes.get(Number(id))) ?? null) : undefined), [id]);
  const firstBookId = useLiveQuery(async () => (await db.cookbooks.orderBy('createdAt').first())?.id ?? 'none', []);

  if (id) {
    if (recipe === undefined) return null;
    if (recipe === null)
      return (
        <Page>
          <BackButton />
          <Empty>Rezept nicht gefunden.</Empty>
        </Page>
      );
    return <RecipeEditor key={recipe.id} recipe={recipe} initialBook={recipe.cookbookIds[0] ?? 'none'} />;
  }
  if (firstBookId === undefined) return null;
  const preset = Number(params.get('kochbuch'));
  return <RecipeEditor initialBook={preset || firstBookId} />;
}

function RecipeEditor({ recipe, initialBook }: { recipe?: Recipe; initialBook: number | 'none' | 'new' }) {
  const navigate = useNavigate();
  const [draft, setDraft] = useState<Draft>(() => (recipe ? toDraft(recipe) : emptyDraft()));
  const ingredientNames = useLiveQuery(knownIngredientNames, []);
  const [book, setBook] = useState<CookbookChoice>({ value: initialBook, newTitle: '' });
  const [problems, setProblems] = useState<string[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pendingPhoto, setPendingPhoto] = useState<PhotoData>();
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const setTrainer = (patch: Partial<Draft['trainer']>) => setDraft((d) => ({ ...d, trainer: { ...d.trainer, ...patch } }));

  const save = async () => {
    const { recipe: data, problems } = fromDraft(draft);
    if (!recipe && !isChoiceValid(book)) problems.push('Name des neuen Kochbuchs fehlt.');
    setProblems(problems);
    if (!data || problems.length) return;
    if (recipe) {
      await rememberTags(data.tags);
      // Fields the form does not show stay as they were.
      // Cookbooks are changed on the recipe page ("Zu Kochbuch hinzufügen").
      // The photo is saved on its own, so its marker is read fresh.
      const keep = { language: recipe.language, favorite: recipe.favorite, photo: (await db.recipes.get(recipe.id))?.photo, cookbookIds: recipe.cookbookIds };
      await db.recipes.put({ ...data, ...keep, id: recipe.id, createdAt: recipe.createdAt });
      navigate(`/rezept/${recipe.id}`, { replace: true });
    } else {
      const [newId] = await addRecipes([data], await resolveCookbook(book));
      if (pendingPhoto) await savePhoto(newId!, pendingPhoto);
      navigate(`/rezept/${newId}`, { replace: true });
    }
  };

  const remove = async () => {
    if (!recipe) return;
    await deleteRecipe(recipe.id);
    navigate(recipe.cookbookIds[0] !== undefined ? `/kochbuch/${recipe.cookbookIds[0]}` : '/rezepte', { replace: true });
  };

  const updateList = <K extends 'ingredients' | 'steps'>(key: K, index: number, patch: Partial<Draft[K][number]>) =>
    setDraft((d) => ({ ...d, [key]: d[key].map((item, i) => (i === index ? { ...item, ...patch } : item)) }));
  const removeItem = (key: 'ingredients' | 'steps', index: number) =>
    setDraft((d) => ({ ...d, [key]: d[key].filter((_, i) => i !== index) }));
  const moveUp = (key: 'ingredients' | 'steps', index: number) =>
    setDraft((d) => {
      if (index === 0) return d;
      const list = [...d[key]] as Draft[typeof key];
      [list[index - 1], list[index]] = [list[index]!, list[index - 1]!];
      return { ...d, [key]: list };
    });

  return (
    <Page>
      <BackButton />
      <h1 className="mt-2 mb-6 text-3xl font-bold tracking-tight">{recipe ? 'Rezept bearbeiten' : 'Neues Rezept'}</h1>

      <form
        className="flex flex-col gap-8"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <Section title="Allgemein">
          <PhotoField recipe={recipe} pending={pendingPhoto} onPending={setPendingPhoto} />
          <Field label="Titel">
            <input value={draft.title} onChange={(e) => set({ title: e.target.value })} className={fieldClass} />
          </Field>
          <Field label="Kurzbeschreibung">
            <textarea
              value={draft.description}
              onChange={(e) => set({ description: e.target.value })}
              rows={2}
              className={`${fieldClass} py-3`}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Kategorie">
              <select value={draft.category} onChange={(e) => set({ category: e.target.value as Category })} className={fieldClass}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABEL[c]}
                  </option>
                ))}
              </select>
            </Field>
            <div className="flex flex-col gap-1">
              <span className="text-sm text-muted">Schwierigkeit</span>
              <div role="radiogroup" aria-label="Schwierigkeit" className="grid grid-cols-3 gap-1 rounded-xl bg-surface p-1">
                {([1, 2, 3] as Difficulty[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    role="radio"
                    aria-checked={draft.difficulty === d}
                    onClick={() => set({ difficulty: d })}
                    className={`min-h-11 rounded-lg text-sm font-medium ${draft.difficulty === d ? 'bg-accent text-accent-contrast' : 'text-muted hover:text-text'}`}
                  >
                    {DIFFICULTY_LABEL[d]}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Portionen">
              <input value={draft.servings} onChange={(e) => set({ servings: e.target.value })} inputMode="numeric" className={fieldClass} />
            </Field>
            <Field label="Vorb. (Min.)">
              <input value={draft.prepMinutes} onChange={(e) => set({ prepMinutes: e.target.value })} inputMode="numeric" className={fieldClass} />
            </Field>
            <Field label="Garen (Min.)">
              <input value={draft.cookMinutes} onChange={(e) => set({ cookMinutes: e.target.value })} inputMode="numeric" className={fieldClass} />
            </Field>
          </div>
          <TagPicker value={draft.tags} onChange={(tags) => set({ tags })} />
          <div className="grid gap-4 sm:grid-cols-2">
            {!recipe && <CookbookPicker choice={book} onChange={setBook} />}
            <Field label="Quelle (Buch, Seite)">
              <input value={draft.source} onChange={(e) => set({ source: e.target.value })} className={fieldClass} />
            </Field>
          </div>
        </Section>

        <Section title="Zutaten">
          <datalist id="units">
            {UNITS.map((u) => (
              <option key={u} value={unitLabel(u)} />
            ))}
          </datalist>
          <datalist id="ingredient-names">
            {ingredientNames?.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
          <ul className="flex flex-col gap-3">
            {draft.ingredients.map((ing, i) => (
              // Narrow: name on its own line, then amount/unit/note, then group/actions. lg: one line.
              <li
                key={i}
                className="grid grid-cols-[4.5rem_5.5rem_minmax(0,1fr)] gap-2 rounded-xl bg-surface p-3 lg:grid-cols-[5rem_6rem_minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
              >
                <input
                  aria-label={`Menge ${i + 1}`}
                  placeholder="Menge"
                  value={ing.amount}
                  onChange={(e) => updateList('ingredients', i, { amount: e.target.value })}
                  inputMode="decimal"
                  className={`${rowField} w-full min-w-0`}
                />
                <input
                  aria-label={`Einheit ${i + 1}`}
                  placeholder="Einheit"
                  list="units"
                  value={ing.unit}
                  onChange={(e) => updateList('ingredients', i, { unit: e.target.value })}
                  className={`${rowField} w-full min-w-0`}
                />
                <input
                  aria-label={`Zutat ${i + 1}`}
                  placeholder="Zutat"
                  list="ingredient-names"
                  value={ing.name}
                  onChange={(e) => updateList('ingredients', i, { name: e.target.value })}
                  className={`${rowField} col-span-3 row-start-1 w-full min-w-0 lg:col-span-1 lg:row-start-auto`}
                />
                <input
                  aria-label={`Hinweis ${i + 1}`}
                  placeholder="Hinweis"
                  value={ing.note}
                  onChange={(e) => updateList('ingredients', i, { note: e.target.value })}
                  className={`${rowField} w-full min-w-0`}
                />
                <input
                  aria-label={`Gruppe ${i + 1}`}
                  placeholder="Gruppe (optional)"
                  value={ing.group}
                  onChange={(e) => updateList('ingredients', i, { group: e.target.value })}
                  className={`${rowField} col-span-2 w-full min-w-0 lg:col-span-1`}
                />
                <div className="justify-self-end">
                  <RowActions index={i} label="Zutat" onUp={() => moveUp('ingredients', i)} onRemove={() => removeItem('ingredients', i)} />
                </div>
              </li>
            ))}
          </ul>
          <AddButton onClick={() => set({ ingredients: [...draft.ingredients, emptyIngredient()] })}>Zutat hinzufügen</AddButton>
        </Section>

        <Section title="Schritte">
          <ol className="flex flex-col gap-3">
            {draft.steps.map((step, i) => (
              <li key={i} className="flex flex-col gap-2 rounded-xl bg-surface p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">Schritt {i + 1}</span>
                  <RowActions index={i} label="Schritt" onUp={() => moveUp('steps', i)} onRemove={() => removeItem('steps', i)} />
                </div>
                <textarea
                  aria-label={`Schritt ${i + 1}`}
                  value={step.text}
                  onChange={(e) => updateList('steps', i, { text: e.target.value })}
                  rows={3}
                  className={`${fieldClass} bg-bg py-3`}
                />
                <div className="grid gap-2 sm:grid-cols-[8rem_1fr]">
                  <input
                    aria-label={`Timer Minuten Schritt ${i + 1}`}
                    placeholder="Timer (Min.)"
                    value={step.minutes}
                    onChange={(e) => updateList('steps', i, { minutes: e.target.value })}
                    inputMode="numeric"
                    className={`${fieldClass} bg-bg px-3`}
                  />
                  <input
                    aria-label={`Tipp Schritt ${i + 1}`}
                    placeholder="Tipp für Anfänger (optional)"
                    value={step.tip}
                    onChange={(e) => updateList('steps', i, { tip: e.target.value })}
                    className={`${fieldClass} bg-bg px-3`}
                  />
                </div>
                <details className="group" open={COACH_FIELDS.some((f) => step[f])}>
                  <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-medium text-accent">
                    <Dumbbell size={16} aria-hidden />
                    Kochtrainer-Tipps
                    {COACH_FIELDS.filter((f) => step[f]).length > 0 && (
                      <span className="text-muted">({COACH_FIELDS.filter((f) => step[f]).length})</span>
                    )}
                  </summary>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {COACH_FIELDS.map((f) => (
                      <textarea
                        key={f}
                        aria-label={`${COACH_LABEL[f]} Schritt ${i + 1}`}
                        placeholder={COACH_LABEL[f]}
                        value={step[f]}
                        onChange={(e) => updateList('steps', i, { [f]: e.target.value })}
                        rows={2}
                        className={`${fieldClass} bg-bg px-3 py-2`}
                      />
                    ))}
                  </div>
                </details>
              </li>
            ))}
          </ol>
          <AddButton onClick={() => set({ steps: [...draft.steps, emptyStep()] })}>Schritt hinzufügen</AddButton>
        </Section>

        <Section title="Nährwerte pro Portion">
          <NutritionFields value={draft.nutrition} onChange={(patch) => setDraft((d) => ({ ...d, nutrition: { ...d.nutrition, ...patch } }))} />
        </Section>

        <Section title="Kochtrainer">
          <p className="-mt-2 text-sm text-muted">Für den Kochtrainer: Zielzeit, Vorbereitung und wie man schneller und besser wird. Listen: ein Eintrag pro Zeile.</p>
          <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
            <Field label="Zielzeit (Min.)">
              <input
                value={draft.trainer.targetMinutes}
                onChange={(e) => setTrainer({ targetMinutes: e.target.value })}
                inputMode="numeric"
                className={fieldClass}
              />
            </Field>
            <Field label="Trainierte Techniken, mit Komma getrennt">
              <input value={draft.trainer.skills} onChange={(e) => setTrainer({ skills: e.target.value })} placeholder="Anbraten, Emulsion" className={fieldClass} />
            </Field>
          </div>
          {(
            [
              ['miseEnPlace', 'Mise en place: was vor dem Kochen vorbereitet wird'],
              ['workflow', 'Ablauf: Reihenfolge und paralleles Arbeiten'],
              ['progression', 'Nächste Stufe: so steigerst du dich'],
            ] as const
          ).map(([key, label]) => (
            <Field key={key} label={label}>
              <textarea value={draft.trainer[key]} onChange={(e) => setTrainer({ [key]: e.target.value })} rows={3} className={`${fieldClass} py-3`} />
            </Field>
          ))}
        </Section>

        <div className="sticky bottom-2 flex flex-col gap-3 rounded-2xl border border-border bg-bg/95 px-3 py-3 backdrop-blur sm:px-4">
          {problems.length > 0 && (
            <p role="alert" className="text-sm text-danger">
              {problems.join(' ')}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className="min-h-12 flex-1 rounded-full bg-accent px-6 font-semibold text-accent-contrast hover:brightness-110 sm:flex-none">
              Speichern
            </button>
            {recipe &&
              (confirmDelete ? (
                <>
                  <button type="button" onClick={() => void remove()} className="min-h-12 rounded-full bg-red-600 px-5 font-semibold text-white">
                    Wirklich löschen
                  </button>
                  <button type="button" onClick={() => setConfirmDelete(false)} className="min-h-12 rounded-full px-4 text-muted">
                    Abbrechen
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="flex min-h-12 items-center gap-2 rounded-full px-4 text-muted hover:text-danger sm:ml-auto"
                >
                  <Trash2 size={18} aria-hidden />
                  Löschen
                </button>
              ))}
          </div>
        </div>
      </form>
    </Page>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className="truncate text-sm text-muted">{label}</span>
      {children}
    </label>
  );
}

function RowActions({ index, label, onUp, onRemove }: { index: number; label: string; onUp: () => void; onRemove: () => void }) {
  return (
    <div className="flex shrink-0">
      <button
        type="button"
        aria-label={`${label} ${index + 1} nach oben`}
        disabled={index === 0}
        onClick={onUp}
        className="grid size-12 place-items-center rounded-xl text-muted hover:text-text disabled:opacity-20"
      >
        <ArrowUp size={18} aria-hidden />
      </button>
      <button
        type="button"
        aria-label={`${label} ${index + 1} entfernen`}
        onClick={onRemove}
        className="grid size-12 place-items-center rounded-xl text-muted hover:text-danger"
      >
        <Trash2 size={18} aria-hidden />
      </button>
    </div>
  );
}

function AddButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-dashed border-border text-muted hover:border-accent hover:text-text"
    >
      <Plus size={18} aria-hidden />
      {children}
    </button>
  );
}
