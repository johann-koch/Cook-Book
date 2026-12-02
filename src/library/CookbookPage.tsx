import { useLiveQuery } from 'dexie-react-hooks';
import { useParams } from 'react-router-dom';
import { db } from '../db/db';
import { BackButton, Empty, Page, RecipeRow } from '../ui/ui';

export function CookbookPage() {
  const id = Number(useParams().id);
  const book = useLiveQuery(() => db.cookbooks.get(id), [id]);
  const recipes = useLiveQuery(() => db.recipes.where('cookbookId').equals(id).sortBy('title'), [id]);

  if (book === undefined && recipes !== undefined) {
    return (
      <Page>
        <BackButton />
        <Empty>Kochbuch nicht gefunden.</Empty>
      </Page>
    );
  }

  return (
    <Page>
      <BackButton />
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
          </div>
        </header>
      )}
      {recipes?.length === 0 && <Empty>Dieses Kochbuch ist noch leer.</Empty>}
      <ul className="grid gap-1 lg:grid-cols-2">{recipes?.map((r) => <RecipeRow key={r.id} recipe={r} />)}</ul>
    </Page>
  );
}
