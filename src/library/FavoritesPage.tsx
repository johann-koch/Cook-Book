import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Heart, Plus } from 'lucide-react';
import { setFavorite } from '../db/actions';
import { db } from '../db/db';
import { RecipePicker } from '../plans/RecipePicker';
import { BackButton, Empty, Page, recipeCount } from '../ui/ui';
import { Chapters } from './CookbookPage';

/** Favorites as a built-in cookbook, like "liked songs": every recipe with the heart set. */
export function FavoritesPage() {
  const recipes = useLiveQuery(() => db.recipes.filter((r) => !!r.favorite).toArray(), []);
  const [adding, setAdding] = useState(false);

  return (
    <Page>
      <BackButton fallback="/bibliothek" />
      <header className="mt-2 mb-6 flex flex-col gap-4 sm:flex-row sm:items-end">
        <div aria-hidden className="grid aspect-square w-36 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-accent to-accent/50 text-accent-contrast shadow-lg sm:w-44">
          <Heart size={64} fill="currentColor" />
        </div>
        <div className="min-w-0">
          <p className="text-sm text-muted">Kochbuch</p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Favoriten</h1>
          <p className="mt-1 text-sm text-muted">{recipeCount(recipes?.length ?? 0)} · immer dabei, auch ohne eigenes Kochbuch</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-4 text-sm font-semibold text-accent-contrast hover:brightness-110"
            >
              <Plus size={18} aria-hidden />
              Rezepte hinzufügen
            </button>
          </div>
        </div>
      </header>
      {adding && (
        <RecipePicker
          title="Zu Favoriten hinzufügen"
          selected={new Set(recipes?.map((r) => r.id))}
          onPick={(r) => void setFavorite(r.id, !r.favorite)}
          onClose={() => setAdding(false)}
          footer={
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="min-h-11 rounded-full bg-accent px-5 text-sm font-semibold text-accent-contrast hover:brightness-110"
              >
                Fertig
              </button>
            </div>
          }
        />
      )}
      {recipes?.length === 0 && <Empty>Noch keine Favoriten. Im Rezept auf das Herz tippen oder hier Rezepte hinzufügen.</Empty>}
      <Chapters recipes={recipes ?? []} />
    </Page>
  );
}
