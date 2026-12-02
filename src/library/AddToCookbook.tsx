import { useState, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Heart, Plus } from 'lucide-react';
import { createCookbook, setFavorite, setInCookbook } from '../db/actions';
import { db, type Recipe } from '../db/db';
import { fieldClass } from '../ui/CookbookPicker';
import { Sheet } from '../ui/Sheet';

/** "Add to playlist" for cookbooks: a recipe can be in any number of cookbooks and in favorites. */
export function AddToCookbook({ recipe: initial, onClose }: { recipe: Recipe; onClose: () => void }) {
  // Books and the recipe in one query, so a new cookbook and its tick appear together.
  const data = useLiveQuery(async () => ({
    books: (await db.cookbooks.toArray()).sort((a, b) => a.title.localeCompare(b.title, 'de')),
    recipe: (await db.recipes.get(initial.id)) ?? initial,
  }), [initial.id]);
  const recipe = data?.recipe ?? initial;
  const books = data?.books;
  const [title, setTitle] = useState('');

  const create = async () => {
    if (!title.trim()) return;
    // One transaction, so the new cookbook never shows up unchecked.
    await db.transaction('rw', db.cookbooks, db.recipes, async () => setInCookbook(recipe.id, await createCookbook(title), true));
    setTitle('');
  };

  return (
    <Sheet
      title="Zu Kochbuch hinzufügen"
      onClose={onClose}
      footer={
        <button type="button" onClick={onClose} className="min-h-12 w-full rounded-full bg-accent font-semibold text-accent-contrast hover:brightness-110">
          Fertig
        </button>
      }
    >
      <ul className="flex flex-col">
        <Row
          label="Favoriten"
          checked={!!recipe.favorite}
          onToggle={() => void setFavorite(recipe.id, !recipe.favorite)}
          cover={
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-accent to-accent/50 text-accent-contrast">
              <Heart size={18} fill="currentColor" />
            </span>
          }
        />
        {books?.map((b) => (
          <Row
            key={b.id}
            label={b.title}
            checked={recipe.cookbookIds.includes(b.id)}
            onToggle={() => void setInCookbook(recipe.id, b.id, !recipe.cookbookIds.includes(b.id))}
            cover={<span className="size-10 shrink-0 rounded-lg" style={{ background: `linear-gradient(140deg, ${b.color}, ${b.color}99)` }} />}
          />
        ))}
      </ul>
      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void create();
        }}
      >
        <label className="min-w-0 flex-1">
          <span className="sr-only">Name des neuen Kochbuchs</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Neues Kochbuch" className={fieldClass} />
        </label>
        <button
          type="submit"
          disabled={!title.trim()}
          aria-label="Kochbuch anlegen"
          className="grid size-12 shrink-0 place-items-center rounded-full bg-surface-2 hover:bg-border disabled:opacity-50"
        >
          <Plus size={20} aria-hidden />
        </button>
      </form>
    </Sheet>
  );
}

function Row({ label, checked, onToggle, cover }: { label: string; checked: boolean; onToggle: () => void; cover: ReactNode }) {
  return (
    <li>
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        onClick={onToggle}
        className="flex min-h-14 w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-surface-2"
      >
        {cover}
        <span className="min-w-0 flex-1 truncate font-medium">{label}</span>
        <span
          aria-hidden
          className={`grid size-8 shrink-0 place-items-center rounded-full ${checked ? 'bg-accent text-accent-contrast' : 'border border-border text-muted'}`}
        >
          {checked ? <Check size={18} /> : <Plus size={18} />}
        </span>
      </button>
    </li>
  );
}
