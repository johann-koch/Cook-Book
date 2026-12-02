import { useState } from 'react';
import { CookbookSettings } from './CookbookSettings';
import { ShareButton } from '../share/ShareButton';
import { exportCookbook } from '../share/package';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useParams } from 'react-router-dom';
import { Pin, Plus, Settings2 } from 'lucide-react';
import { setPinned } from '../db/actions';
import { CATEGORIES, CATEGORY_LABEL, db } from '../db/db';
import { BackButton, Empty, Page, RecipeRow } from '../ui/ui';

export function CookbookPage() {
  const id = Number(useParams().id);
  const [editing, setEditing] = useState(false);
  const book = useLiveQuery(() => db.cookbooks.get(id), [id]);
  const recipes = useLiveQuery(() => db.recipes.where('cookbookId').equals(id).toArray(), [id]);
  // Chapters in menu order (breakfast ... drink), recipes alphabetical within.
  const chapters = CATEGORIES.map((category) => ({
    category,
    recipes: (recipes ?? []).filter((r) => r.category === category).sort((a, b) => a.title.localeCompare(b.title, 'de')),
  })).filter((c) => c.recipes.length > 0);

  if (book === undefined && recipes !== undefined) {
    return (
      <Page>
        <BackButton fallback="/bibliothek" />
        <Empty>Kochbuch nicht gefunden.</Empty>
      </Page>
    );
  }

  return (
    <Page>
      <BackButton fallback="/bibliothek" />
      {book && (
        <header className="mt-2 mb-6 flex flex-col gap-4 sm:flex-row sm:items-end">
          <div
            aria-hidden
            className="aspect-square w-36 shrink-0 rounded-xl shadow-lg sm:w-44"
            style={{ background: `linear-gradient(140deg, ${book.color}, ${book.color}99)` }}
          />
          <div className="min-w-0">
            <p className="text-sm text-muted">Kochbuch</p>
            <h1 className="text-3xl font-bold tracking-tight break-words sm:text-4xl">{book.title}</h1>
            {book.description && <p className="mt-1 text-muted">{book.description}</p>}
            <p className="mt-1 text-sm text-muted">
              {[book.author, `${recipes?.length ?? 0} Rezepte`].filter(Boolean).join(' · ')}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link
                to={`/neu?kochbuch=${book.id}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-surface-2 px-4 text-sm font-medium hover:bg-border"
              >
                <Plus size={18} aria-hidden />
                Rezept hinzufügen
              </Link>
              <button
                type="button"
                aria-pressed={!!book.pinned}
                aria-label="Auf Startseite anpinnen"
                onClick={() => void setPinned(book.id, !book.pinned)}
                className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium ${
                  book.pinned ? 'bg-accent text-accent-contrast' : 'bg-surface-2 hover:bg-border'
                }`}
              >
                <Pin size={18} aria-hidden fill={book.pinned ? 'currentColor' : 'none'} />
                {book.pinned ? 'Angepinnt' : 'Auf Startseite anpinnen'}
              </button>
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-surface-2 px-4 text-sm font-medium hover:bg-border"
              >
                <Settings2 size={18} aria-hidden />
                Bearbeiten
              </button>
              <ShareButton
                load={() => exportCookbook(book.id)}
                label="Kochbuch teilen"
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-surface-2 px-4 text-sm font-medium hover:bg-border disabled:opacity-50"
              />
            </div>
          </div>
        </header>
      )}
      {editing && book && <CookbookSettings book={book} recipeCount={recipes?.length ?? 0} onClose={() => setEditing(false)} />}
      {recipes?.length === 0 && <Empty>Dieses Kochbuch ist noch leer.</Empty>}
      {chapters.map(({ category, recipes: list }) => (
        <section key={category} aria-labelledby={`ch-${category}`} className="mb-6">
          <h2 id={`ch-${category}`} className="mb-1 text-sm font-semibold tracking-wide text-muted uppercase">
            {CATEGORY_LABEL[category]}
          </h2>
          <ul className="grid gap-1 lg:grid-cols-2">
            {list.map((r) => (
              <RecipeRow key={r.id} recipe={r} />
            ))}
          </ul>
        </section>
      ))}
    </Page>
  );
}
