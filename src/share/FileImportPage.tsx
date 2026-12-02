import { useState, type ChangeEvent, type DragEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { BookOpen, CalendarDays, Check, FileUp, ShoppingCart } from 'lucide-react';
import { db } from '../db/db';
import { CookbookPicker, isChoiceValid, resolveCookbook, type CookbookChoice } from '../ui/CookbookPicker';
import { BackButton, Page } from '../ui/ui';
import { MAX_FILE_BYTES, PackageError, importPackage, previewImport, readPackage, type ImportPreview, type ImportResult, type SharePackage } from './package';

const FRIENDS = 'Von Freunden';
const KIND_TEXT: Record<SharePackage['kind'], string> = {
  recipe: 'Rezept',
  cookbook: 'Kochbuch',
  plan: 'Wochenplan',
  shopping: 'Einkaufsliste',
  backup: 'Sicherung',
};

type Loaded = { pkg: SharePackage; preview: ImportPreview };

export function FileImportPage() {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [result, setResult] = useState<{ result: ImportResult; pkg: SharePackage } | null>(null);

  const open = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setResult(null);
    setLoaded(null);
    try {
      if (file.size > MAX_FILE_BYTES) throw new PackageError('Die Datei ist zu groß.');
      const pkg = readPackage(await file.text());
      setLoaded({ pkg, preview: await previewImport(pkg) });
    } catch (err) {
      setError(err instanceof PackageError ? err.message : 'Die Datei konnte nicht gelesen werden.');
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    void open(e.dataTransfer.files[0]);
  };

  return (
    <Page>
      <BackButton fallback="/neu" />
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Datei importieren</h1>
      <p className="mt-1 mb-6 text-muted">Rezepte, Kochbücher, Wochenpläne und Einkaufslisten von Freunden übernehmen, oder eine Sicherung einspielen.</p>

      <label
        onDragOver={(e) => (e.preventDefault(), setDragging(true))}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-6 text-center ${
          dragging ? 'border-accent bg-accent/10' : 'border-border hover:bg-surface'
        }`}
      >
        <FileUp size={32} aria-hidden className="text-accent" />
        <span className="font-semibold">Datei auswählen</span>
        <span className="text-sm text-muted">
          Die Datei endet auf .html. Auf dem Handy liegt sie meist unter Downloads oder in der Dateien-App (aus WhatsApp vorher „Sichern“ bzw.
          „In Dateien speichern“ tippen).
        </span>
        <input
          type="file"
          accept=".html,.htm,.json,.txt,text/html,application/json,text/plain"
          className="sr-only"
          onChange={(e: ChangeEvent<HTMLInputElement>) => {
            void open(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </label>

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-red-500/10 p-4 text-danger">
          {error}
        </p>
      )}
      {loaded && !result && <Preview loaded={loaded} onDone={(r) => setResult({ result: r, pkg: loaded.pkg })} />}
      {result && <Done {...result} />}
    </Page>
  );
}

function Preview({ loaded: { pkg, preview }, onDone }: { loaded: Loaded; onDone: (r: ImportResult) => void }) {
  const friendsBook = useLiveQuery(async () => (await db.cookbooks.where('title').equals(FRIENDS).first())?.id ?? null, []);
  const [choice, setChoice] = useState<CookbookChoice | null>(null);
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const needsCookbook = preview.newRecipes > 0 && pkg.recipes.some((r) => r.cookbookRef === undefined);
  const effective: CookbookChoice = choice ?? (friendsBook ? { value: friendsBook, newTitle: '' } : { value: 'new', newTitle: FRIENDS });
  const titles = pkg.recipes.map((r) => r.title);

  const run = async () => {
    if (mode === 'replace' && !confirm) return setConfirm(true);
    setBusy(true);
    try {
      const targetCookbookId = needsCookbook ? await resolveCookbook(effective) : undefined;
      onDone(await importPackage(pkg, { targetCookbookId, replace: mode === 'replace' }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="Vorschau" className="mt-6 rounded-2xl bg-surface p-5">
      <p className="text-sm text-muted">{KIND_TEXT[pkg.kind]}</p>
      <h2 className="text-2xl font-bold break-words">{pkg.title}</h2>
      <ul className="mt-3 flex flex-col gap-1">
        {pkg.recipes.length > 0 && (
          <li>
            <b>{pkg.recipes.length}</b> {pkg.recipes.length === 1 ? 'Rezept' : 'Rezepte'}
            {preview.knownRecipes > 0 && <span className="text-muted"> · {preview.knownRecipes} davon hast du schon (werden nicht doppelt angelegt)</span>}
          </li>
        )}
        {preview.cookbooks.map((b) => (
          <li key={b.title}>
            Kochbuch „{b.title}“ <span className="text-muted">{b.exists ? '· wird ergänzt' : '· neu'}</span>
          </li>
        ))}
        {preview.plans.map((p) => (
          <li key={p}>
            {pkg.kind === 'shopping' ? 'Einkaufsliste und Wochenplan' : 'Wochenplan'} „{p}“
          </li>
        ))}
      </ul>
      {pkg.kind !== 'backup' && titles.length > 0 && (
        <p className="mt-2 text-sm text-muted">
          {titles.slice(0, 8).join(', ')}
          {titles.length > 8 ? ` und ${titles.length - 8} weitere` : ''}
        </p>
      )}

      {needsCookbook && mode === 'merge' && (
        <div className="mt-4">
          <CookbookPicker choice={effective} onChange={setChoice} />
        </div>
      )}

      {pkg.kind === 'backup' && (
        <fieldset className="mt-4 flex flex-col gap-2">
          <legend className="mb-1 text-sm text-muted">Wie einspielen?</legend>
          {(
            [
              ['merge', 'Ergänzen', 'Fehlendes kommt dazu, deine Daten bleiben.'],
              ['replace', 'Alles ersetzen', 'Löscht alle Rezepte, Kochbücher, Pläne und Trainingszeiten auf diesem Gerät und stellt die Sicherung her.'],
            ] as const
          ).map(([value, label, hint]) => (
            <label key={value} className={`flex min-h-12 cursor-pointer gap-3 rounded-xl p-3 ${mode === value ? 'bg-surface-2' : ''}`}>
              <input type="radio" name="mode" checked={mode === value} onChange={() => (setMode(value), setConfirm(false))} className="mt-1 size-5 accent-[var(--color-accent)]" />
              <span>
                <span className="block font-medium">{label}</span>
                <span className="block text-sm text-muted">{hint}</span>
              </span>
            </label>
          ))}
        </fieldset>
      )}

      {confirm && (
        <p role="alert" className="mt-4 rounded-xl bg-red-500/10 p-3 text-danger">
          Wirklich alles auf diesem Gerät ersetzen? Das lässt sich nicht rückgängig machen.
        </p>
      )}
      <button
        type="button"
        onClick={() => void run()}
        disabled={busy || (needsCookbook && mode === 'merge' && !isChoiceValid(effective))}
        className={`mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-full font-semibold disabled:opacity-50 ${
          confirm ? 'bg-red-500 text-white' : 'bg-accent text-accent-contrast hover:brightness-110'
        }`}
      >
        <Check size={20} aria-hidden />
        {confirm ? 'Ja, alles ersetzen' : mode === 'replace' ? 'Sicherung einspielen' : 'Importieren'}
      </button>
    </section>
  );
}

function Done({ result, pkg }: { result: ImportResult; pkg: SharePackage }) {
  const link = 'flex min-h-12 items-center gap-3 rounded-xl bg-surface-2 px-4 font-medium hover:bg-border';
  return (
    <section aria-label="Ergebnis" className="mt-6 rounded-2xl bg-surface p-5">
      <h2 className="text-xl font-bold">Übernommen</h2>
      <p className="mt-1 text-muted">
        {result.added === 1 ? '1 neues Rezept' : `${result.added} neue Rezepte`}
        {result.recipeIds.length > result.added ? `, ${result.recipeIds.length - result.added} waren schon da` : ''}.
      </p>
      <div className="mt-4 flex flex-col gap-2">
        {result.planIds.map((id) => (
          <Link key={id} to={pkg.kind === 'shopping' ? `/plan/${id}/einkauf` : `/plan/${id}`} className={link}>
            {pkg.kind === 'shopping' ? <ShoppingCart size={20} aria-hidden /> : <CalendarDays size={20} aria-hidden />}
            {pkg.kind === 'shopping' ? 'Einkaufsliste öffnen' : 'Wochenplan öffnen'}
          </Link>
        ))}
        {result.cookbookIds.length === 1 && (
          <Link to={`/kochbuch/${result.cookbookIds[0]}`} className={link}>
            <BookOpen size={20} aria-hidden />
            Kochbuch öffnen
          </Link>
        )}
        {pkg.kind === 'recipe' && result.recipeIds.length === 1 && (
          <Link to={`/rezept/${result.recipeIds[0]}`} className={link}>
            <BookOpen size={20} aria-hidden />
            Rezept öffnen
          </Link>
        )}
        {pkg.kind === 'backup' && (
          <Link to="/bibliothek" className={link}>
            <BookOpen size={20} aria-hidden />
            Zur Bibliothek
          </Link>
        )}
      </div>
    </section>
  );
}
