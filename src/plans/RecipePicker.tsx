import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Search } from 'lucide-react';
import { CATEGORIES, CATEGORY_LABEL, db, type Category, type Recipe } from '../db/db';
import { filterRecipes } from '../recipes/search';
import { Sheet } from '../ui/Sheet';
import { RecipeMeta, categoryColor } from '../ui/ui';

/** Search and pick one recipe. `suggest` preselects a category filter. */
export function RecipePicker({
  title,
  suggest,
  onPick,
  onClose,
}: {
  title: string;
  suggest?: Category;
  onPick: (recipe: Recipe) => void;
  onClose: () => void;
}) {
  const all = useLiveQuery(() => db.recipes.orderBy('title').toArray(), []);
  const [query, setQuery] = useState('');
  const [chosen, setCategory] = useState<Category | undefined | 'auto'>('auto');
  const available = useMemo(() => new Set(all?.map((r) => r.category)), [all]);
  // The suggestion only applies while the user has not chosen and recipes of that kind exist.
  const category = chosen === 'auto' ? (suggest && available.has(suggest) ? suggest : undefined) : chosen;
  const recipes = useMemo(() => filterRecipes(all ?? [], query, category), [all, query, category]);

  return (
    <Sheet title={title} onClose={onClose}>
      <label className="relative mb-3 block">
        <span className="sr-only">Rezept suchen</span>
        <Search size={20} aria-hidden className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rezept suchen"
          className="min-h-12 w-full rounded-full border border-border bg-bg pr-4 pl-12 text-base outline-none focus:border-accent"
        />
      </label>
      <div role="group" aria-label="Kategorie" className="mb-3 flex flex-wrap gap-2">
        {[undefined, ...CATEGORIES.filter((c) => available.has(c))].map((c) => (
          <button
            key={c ?? 'alle'}
            type="button"
            aria-pressed={c === category}
            onClick={() => setCategory(c)}
            className={`min-h-11 rounded-full px-4 text-sm font-medium ${c === category ? 'bg-accent text-accent-contrast' : 'bg-surface-2 hover:bg-border'}`}
          >
            {c ? CATEGORY_LABEL[c] : 'Alle'}
          </button>
        ))}
      </div>
      {all && recipes.length === 0 && <p className="py-6 text-center text-muted">Keine passenden Rezepte.</p>}
      <ul className="flex flex-col">
        {recipes.map((r) => (
          <li key={r.id}>
            <button
              type="button"
              onClick={() => onPick(r)}
              className="flex min-h-16 w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-surface-2"
            >
              <span aria-hidden className="size-10 shrink-0 rounded-lg" style={{ background: categoryColor(r.category) }} />
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-medium">{r.title}</span>
                <RecipeMeta recipe={r} />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
