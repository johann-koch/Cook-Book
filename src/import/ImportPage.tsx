import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Check, ClipboardPaste, Copy, PencilLine, XCircle, FileUp } from 'lucide-react';
import { CATEGORY_LABEL, db } from '../db/db';
import { addRecipes } from '../db/actions';
import { Ingredients } from '../recipes/RecipePage';
import { formatMinutes } from '../recipes/format';
import { canReadClipboard, copyText } from '../ui/clipboard';
import { CookbookPicker, isChoiceValid, resolveCookbook, type CookbookChoice } from '../ui/CookbookPicker';
import { Page } from '../ui/ui';
import { parseImport, type RecipeData } from './parse';
import { importPrompt } from './prompt';
import { knownIngredientNames } from '../ingredients/known';
import { allTags } from '../tags/tags';
import { NutritionCard } from '../nutrition/NutritionCard';

export function ImportPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [copied, setCopied] = useState<'ok' | 'fail' | null>(null);
  const names = useLiveQuery(knownIngredientNames, []);
  const tags = useLiveQuery(allTags, []);
  const prompt = useMemo(() => importPrompt(names, tags), [names, tags]);
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);
  const firstBookId = useLiveQuery(async () => (await db.cookbooks.orderBy('createdAt').first())?.id ?? 'new', []);
  const [choice, setChoice] = useState<CookbookChoice | null>(
    params.get('kochbuch') ? { value: Number(params.get('kochbuch')), newTitle: '' } : null,
  );
  const effectiveChoice: CookbookChoice = choice ?? { value: firstBookId ?? 'none', newTitle: '' };

  const result = useMemo(() => (text.trim() ? parseImport(text) : null), [text]);
  // Nutrition is an estimate by the AI: saving needs a look at it first. Bound to the text, so new input asks again.
  const [checkedFor, setCheckedFor] = useState<string | null>(null);
  const needsCheck = !!result?.recipes.some((r) => r.nutrition);
  const nutritionChecked = !needsCheck || checkedFor === text;
  const resultRef = useRef<HTMLDivElement>(null);
  const hasResult = !!result;
  useEffect(() => {
    if (hasResult) resultRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }, [hasResult]);

  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(null), 2500);
    return () => window.clearTimeout(t);
  }, [copied]);

  const save = async () => {
    if (!result?.recipes.length || !isChoiceValid(effectiveChoice) || !nutritionChecked) return;
    setSaving(true);
    try {
      const cookbookId = await resolveCookbook(effectiveChoice);
      const ids = await addRecipes(result.recipes, cookbookId);
      if (ids.length === 1) navigate(`/rezept/${ids[0]}`, { replace: true });
      else navigate(cookbookId ? `/kochbuch/${cookbookId}` : '/rezepte', { replace: true });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Rezept hinzufügen</h1>
          <p className="mt-1 text-muted">Rezept aus einem Kochbuch mit einer beliebigen KI umwandeln.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/datei" className="flex min-h-11 items-center gap-2 rounded-full bg-surface-2 px-4 text-sm font-medium hover:bg-border">
            <FileUp size={18} aria-hidden />
            Datei importieren
          </Link>
          <Link to={`/rezept/neu${params.get('kochbuch') ? `?kochbuch=${params.get('kochbuch')}` : ''}`} className="flex min-h-11 items-center gap-2 rounded-full bg-surface-2 px-4 text-sm font-medium hover:bg-border">
            <PencilLine size={18} aria-hidden />
            Von Hand eingeben
          </Link>
        </div>
      </div>

      <ol className="flex flex-col gap-4">
        <StepCard n={1} title="Prompt kopieren">
          <p className="mb-4 text-muted">
            Öffne ChatGPT, Claude, Gemini oder eine andere KI. Füge die Prompt ein und direkt darunter den Rezepttext aus dem Kochbuch. Dann
            absenden. Mehrere Rezepte auf einmal gehen auch.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={async () => setCopied((await copyText(prompt)) ? 'ok' : 'fail')}
              className="flex min-h-12 items-center gap-2 rounded-full bg-accent px-6 font-semibold text-accent-contrast hover:brightness-110"
            >
              {copied === 'ok' ? <Check size={20} aria-hidden /> : <Copy size={20} aria-hidden />}
              {copied === 'ok' ? 'Kopiert' : 'Prompt kopieren'}
            </button>
            {copied === 'fail' && <span className="text-sm text-muted">Kopieren nicht möglich. Bitte unten markieren und kopieren.</span>}
          </div>
          <details className="mt-3" open={copied === 'fail'}>
            <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-medium text-accent">Prompt ansehen</summary>
            <pre className="max-h-72 overflow-auto rounded-xl bg-bg p-3 text-xs leading-relaxed break-words whitespace-pre-wrap select-all">
              {prompt}
            </pre>
          </details>
        </StepCard>

        <StepCard n={2} title="Antwort der KI einfügen">
          <p className="mb-3 text-muted">Kopiere die komplette Antwort der KI und füge sie hier ein.</p>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="Antwort der KI"
            placeholder='{"titel": "…", …}'
            rows={6}
            spellCheck={false}
            className="w-full rounded-xl border border-border bg-bg p-3 font-mono text-sm outline-none focus:border-accent"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            {canReadClipboard() && (
              <button
                type="button"
                onClick={async () => setText(await navigator.clipboard.readText().catch(() => text))}
                className="flex min-h-11 items-center gap-2 rounded-full bg-surface-2 px-4 text-sm font-medium hover:bg-border"
              >
                <ClipboardPaste size={18} aria-hidden />
                Aus Zwischenablage einfügen
              </button>
            )}
            {text && (
              <button type="button" onClick={() => setText('')} className="min-h-11 rounded-full px-4 text-sm text-muted hover:text-text">
                Leeren
              </button>
            )}
          </div>
        </StepCard>

        {result && (
          <StepCard n={3} title="Prüfen und speichern">
            <div ref={resultRef} className="-mt-16 pt-16" aria-hidden />
            {result.errors.map((e) => (
              <Message key={e} kind="error">
                {e}
              </Message>
            ))}
            {result.warnings.length > 0 && (
              <Message kind="warning">
                <span className="font-medium">Bitte ansehen, später im Rezept änderbar:</span>
                <ul className="mt-1 list-disc pl-5">
                  {result.warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </Message>
            )}
            {result.recipes.length > 0 && (
              <>
                <ul className="mb-4 flex flex-col gap-2">
                  {result.recipes.map((r, i) => (
                    <Preview key={i} recipe={r} />
                  ))}
                </ul>
                {needsCheck && (
                  <label className="mb-4 flex min-h-11 cursor-pointer items-start gap-3 rounded-xl bg-bg p-3 text-sm">
                    <input
                      type="checkbox"
                      checked={checkedFor === text}
                      onChange={(e) => setCheckedFor(e.target.checked ? text : null)}
                      className="mt-0.5 size-5 shrink-0 accent-[var(--color-accent)]"
                    />
                    <span>
                      <span className="font-medium">Nährwerte geprüft.</span> Die Werte pro Portion sind von der KI geschätzt. Sie stehen in der Vorschau oben (Rezept antippen) und lassen sich später im Rezept ändern.
                    </span>
                  </label>
                )}
                <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto]">
                  <CookbookPicker choice={effectiveChoice} onChange={setChoice} />
                  <button
                    type="button"
                    disabled={saving || !isChoiceValid(effectiveChoice) || !nutritionChecked}
                    onClick={() => void save()}
                    className="min-h-12 rounded-full bg-accent px-6 font-semibold text-accent-contrast hover:brightness-110 disabled:opacity-40"
                  >
                    {result.recipes.length === 1 ? 'Rezept speichern' : `${result.recipes.length} Rezepte speichern`}
                  </button>
                </div>
              </>
            )}
          </StepCard>
        )}
      </ol>
    </Page>
  );
}

function StepCard({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="rounded-2xl bg-surface p-4 sm:p-6">
      <h2 className="mb-3 flex items-center gap-3 text-lg font-semibold">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-2 text-sm">{n}</span>
        {title}
      </h2>
      {children}
    </li>
  );
}

function Message({ kind, children }: { kind: 'error' | 'warning'; children: ReactNode }) {
  const Icon = kind === 'error' ? XCircle : AlertTriangle;
  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={`mb-3 flex gap-3 rounded-xl p-3 text-sm ${kind === 'error' ? 'bg-red-500/15 text-danger' : 'bg-amber-500/10 text-warn'}`}
    >
      <Icon size={18} aria-hidden className="mt-0.5 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function Preview({ recipe }: { recipe: RecipeData }) {
  return (
    <li className="rounded-xl border border-border">
      <details>
        <summary className="flex min-h-14 cursor-pointer list-none flex-col justify-center px-4 py-2">
          <span className="font-semibold">{recipe.title}</span>
          <span className="text-sm text-muted">
            {CATEGORY_LABEL[recipe.category]} · {recipe.servings} Portionen · {formatMinutes(recipe.prepMinutes + recipe.cookMinutes)} ·{' '}
            {recipe.ingredients.length} Zutaten · {recipe.steps.length} Schritte ·{' '}
            {recipe.nutrition ? `${recipe.nutrition.kcal} kcal pro Portion` : 'ohne Nährwerte'}
          </span>
        </summary>
        <div className="grid gap-6 border-t border-border p-4 md:grid-cols-[minmax(14rem,18rem)_1fr]">
          <div>
            <Ingredients recipe={{ ...recipe, id: 0, cookbookIds: [], createdAt: 0 }} factor={1} />
            {recipe.nutrition && <NutritionCard nutrition={recipe.nutrition} servings={recipe.servings} />}
          </div>
          <ol className="flex list-decimal flex-col gap-2 pl-5">
            {recipe.steps.map((s, i) => (
              <li key={i}>
                {s.text}
                {s.tip && <p className="mt-1 text-sm text-muted">Tipp: {s.tip}</p>}
              </li>
            ))}
          </ol>
        </div>
      </details>
    </li>
  );
}
