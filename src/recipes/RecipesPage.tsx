import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useSearchParams } from 'react-router-dom';
import { Carrot, Check, Heart, Search, X } from 'lucide-react';
import { CATEGORIES, CATEGORY_LABEL, db, type Category } from '../db/db';
import { Empty, Page, RecipeRow } from '../ui/ui';
import { filterRecipes } from './search';
import { usedTags } from '../tags/tags';
import { IngredientFilter } from './IngredientFilter';

export function RecipesPage() {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const category = (params.get('kategorie') as Category | null) ?? undefined;
  // Joined to a string so the memo below only changes when the tags do.
  const tagParam = params.getAll('tag').join('\n');
  const chosen = useMemo(() => (tagParam ? tagParam.split('\n') : []), [tagParam]);
  const ingredientParam = params.getAll('zutat').join('\n');
  const ingredients = useMemo(() => (ingredientParam ? ingredientParam.split('\n') : []), [ingredientParam]);
  const [picking, setPicking] = useState(false);
  const all = useLiveQuery(() => db.recipes.orderBy('title').toArray(), []);
  const tags = useLiveQuery(usedTags, []) ?? [];
  const favorites = params.get('favoriten') === '1';
  const recipes = useMemo(
    () => filterRecipes(all ?? [], query, category, chosen, ingredients).filter((r) => !favorites || r.favorite),
    [all, query, category, chosen, ingredients, favorites],
  );
  // Chosen tags first, so they stay in view in the scrolling row.
  const tagRow = [...chosen, ...tags.filter((t) => !chosen.includes(t))];
  const toggleTag = (tag: string) =>
    setParams(
      (p) => {
        const next = chosen.includes(tag) ? chosen.filter((t) => t !== tag) : [...chosen, tag];
        p.delete('tag');
        next.forEach((t) => p.append('tag', t));
        return p;
      },
      { replace: true },
    );

  const setIngredients = (next: string[]) =>
    setParams(
      (p) => {
        p.delete('zutat');
        next.forEach((t) => p.append('zutat', t));
        return p;
      },
      { replace: true },
    );

  const update = (key: string, value?: string) =>
    setParams(
      (p) => {
        if (value) p.set(key, value);
        else p.delete(key);
        return p;
      },
      { replace: true },
    );

  return (
    <Page>
      <h1 className="mb-4 text-3xl font-bold tracking-tight">Rezepte</h1>

      <label className="relative mb-3 block">
        <span className="sr-only">Rezepte durchsuchen</span>
        <Search size={20} aria-hidden className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={query}
          onChange={(e) => update('q', e.target.value)}
          placeholder="Titel, Zutat oder Stichwort"
          className="min-h-12 w-full rounded-full border border-border bg-surface pr-12 pl-12 text-base outline-none focus:border-accent"
        />
        {query && (
          <button
            type="button"
            aria-label="Suche leeren"
            onClick={() => update('q')}
            className="absolute top-1/2 right-1 grid size-11 -translate-y-1/2 place-items-center rounded-full text-muted hover:text-text"
          >
            <X size={18} aria-hidden />
          </button>
        )}
      </label>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setPicking(true)}
          className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium ${
            ingredients.length ? 'bg-accent/15 text-text ring-1 ring-accent' : 'bg-surface-2 text-text hover:bg-border'
          }`}
        >
          <Carrot size={18} aria-hidden />
          {ingredients.length ? `Zutaten (${ingredients.length})` : 'Nach Zutaten suchen'}
        </button>
        {ingredients.map((i) => (
          <button
            key={i}
            type="button"
            aria-label={`${i} aus der Zutatensuche entfernen`}
            onClick={() => setIngredients(ingredients.filter((t) => t !== i))}
            className="inline-flex min-h-11 max-w-full items-center gap-1 rounded-full border border-accent bg-accent/15 px-4 text-sm font-semibold break-words"
          >
            {i}
            <X size={16} aria-hidden className="shrink-0" />
          </button>
        ))}
      </div>
      {picking && all && <IngredientFilter recipes={all} chosen={ingredients} onChange={setIngredients} onClose={() => setPicking(false)} />}

      <div role="group" aria-label="Kategorie" className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {[undefined, ...CATEGORIES].map((c) => {
          const active = c === category;
          return (
            <button
              key={c ?? 'alle'}
              type="button"
              aria-pressed={active}
              onClick={() => update('kategorie', c)}
              className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-medium ${
                active ? 'bg-accent text-accent-contrast' : 'bg-surface-2 text-text hover:bg-border'
              }`}
            >
              {c ? CATEGORY_LABEL[c] : 'Alle'}
            </button>
          );
        })}
      </div>

      {(tagRow.length > 0 || favorites) && (
        <div role="group" aria-label="Stichworte" className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          <button
            type="button"
            aria-pressed={favorites}
            onClick={() => update('favoriten', favorites ? undefined : '1')}
            className={`inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border px-4 text-sm ${
              favorites ? 'border-accent bg-accent/15 font-semibold text-text' : 'border-border text-muted hover:text-text'
            }`}
          >
            <Heart size={16} aria-hidden fill={favorites ? 'currentColor' : 'none'} />
            Favoriten
          </button>
          {tagRow.map((t) => {
            const active = chosen.includes(t);
            return (
              <button
                key={t}
                type="button"
                aria-pressed={active}
                onClick={() => toggleTag(t)}
                className={`inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border px-4 text-sm ${
                  active ? 'border-accent bg-accent/15 font-semibold text-text' : 'border-border text-muted hover:text-text'
                }`}
              >
                {active && <Check size={16} aria-hidden />}
                {t}
              </button>
            );
          })}
        </div>
      )}

      {all && recipes.length === 0 && (
        <Empty>{favorites && !all.some((r) => r.favorite) ? 'Noch keine Favoriten. Im Rezept auf das Herz tippen.' : 'Keine passenden Rezepte.'}</Empty>
      )}
      <ul className="grid gap-1 lg:grid-cols-2">{recipes.map((r) => <RecipeRow key={r.id} recipe={r} />)}</ul>
    </Page>
  );
}
