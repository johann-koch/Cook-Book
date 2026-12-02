import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, FolderMinus, Trash2 } from 'lucide-react';
import type { Cookbook } from '../db/db';
import { COVER_COLORS, deleteCookbook, onlyInCookbook, updateCookbook } from '../db/actions';
import { useLiveQuery } from 'dexie-react-hooks';
import { fieldClass } from '../ui/CookbookPicker';
import { ConfirmButton, Sheet } from '../ui/Sheet';

const COLOR_NAMES = ['Rot', 'Gelb', 'Grün', 'Blau', 'Rosa', 'Braun', 'Türkis', 'Lila'];

export function CookbookSettings({ book, recipeCount, onClose, isNew = false }: { book: Cookbook; recipeCount: number; onClose: () => void; isNew?: boolean }) {
  const navigate = useNavigate();
  const [title, setTitle] = useState(book.title);
  const [author, setAuthor] = useState(book.author ?? '');
  const [description, setDescription] = useState(book.description ?? '');
  const [confirm, setConfirm] = useState<'keep' | 'all' | null>(null);
  // Recipes that are also in another cookbook are never deleted with this one.
  const only = useLiveQuery(() => onlyInCookbook(book.id), [book.id, recipeCount]) ?? 0;
  const shared = recipeCount - only;
  const count = (n: number) => (n === 1 ? '1 Rezept' : `${n} Rezepte`);

  // Saved when the sheet closes; an empty title keeps the old one.
  const close = () => {
    void updateCookbook(book.id, {
      title: title.trim() || book.title,
      author: author.trim() || undefined,
      description: description.trim() || undefined,
    });
    onClose();
  };
  const remove = async (withRecipes: boolean) => {
    await deleteCookbook(book.id, withRecipes);
    onClose();
    navigate('/bibliothek', { replace: true });
  };

  return (
    <Sheet title="Kochbuch bearbeiten" onClose={close}>
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1">
          <span className="text-sm text-muted">Name</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            // A new cookbook starts with a placeholder name: selected, so typing replaces it.
            autoFocus={isNew}
            onFocus={(e) => isNew && e.target.select()}
            className={`${fieldClass} bg-bg`}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-muted">Autor oder Quelle</span>
          <input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="z. B. Oma, Jamie Oliver" className={`${fieldClass} bg-bg`} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-muted">Beschreibung</span>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className={`${fieldClass} bg-bg py-3`} />
        </label>
        <div className="flex flex-col gap-1">
          <span className="text-sm text-muted">Farbe</span>
          <div role="radiogroup" aria-label="Farbe" className="grid grid-cols-4 gap-2 sm:grid-cols-8">
            {COVER_COLORS.map((c, i) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={book.color === c}
                aria-label={COLOR_NAMES[i] ?? c}
                onClick={() => void updateCookbook(book.id, { color: c })}
                className="grid h-11 place-items-center rounded-xl"
                style={{ background: c }}
              >
                {book.color === c && <Check size={20} strokeWidth={3} className="text-black/70" aria-hidden />}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1 border-t border-border pt-3">
          <ConfirmButton
            icon={<FolderMinus size={18} aria-hidden />}
            label="Kochbuch löschen, Rezepte behalten"
            confirmLabel="Wirklich löschen"
            active={confirm === 'keep'}
            onAsk={() => setConfirm('keep')}
            onConfirm={() => void remove(false)}
          />
          {only > 0 && (
            <ConfirmButton
              icon={<Trash2 size={18} aria-hidden />}
              label={`Kochbuch und ${count(only)} löschen`}
              confirmLabel={`Wirklich ${count(only)} löschen`}
              active={confirm === 'all'}
              onAsk={() => setConfirm('all')}
              onConfirm={() => void remove(true)}
            />
          )}
          <p className="px-2 text-xs text-muted">
            Behaltene Rezepte findest du unter Rezepte. Gelöschte Rezepte verschwinden auch aus den Wochenplänen.
            {shared > 0 && ` ${count(shared)} ${shared === 1 ? 'steht' : 'stehen'} auch in anderen Kochbüchern und ${shared === 1 ? 'bleibt' : 'bleiben'} immer erhalten.`}
          </p>
        </div>
      </div>
    </Sheet>
  );
}
