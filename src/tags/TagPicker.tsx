import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Pencil, Plus, X } from 'lucide-react';
import { fieldClass } from '../ui/CookbookPicker';
import { MAX_TAG_LENGTH, addTag, allTags, deleteTag, normalizeTag, sortTags, tagCounts } from './tags';

/** Shown before "show all": enough for the presets and a few own tags. */
const COLLAPSED = 14;

const chip = 'inline-flex min-h-11 max-w-full items-center gap-1 rounded-full px-4 text-sm font-medium break-all';

/**
 * Selection chips for all tags of the database, plus a field for a new one.
 * "Bearbeiten" switches to managing the list: tags no recipe has can be deleted (also presets like "vegan").
 */
export function TagPicker({ value, onChange }: { value: string[]; onChange: (tags: string[]) => void }) {
  const known = useLiveQuery(allTags, []) ?? [];
  const counts = useLiveQuery(tagCounts, []);
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);

  const all = sortTags([...known, ...value]);
  // Selected tags stay visible when collapsed; while editing every tag is shown.
  const visible = open || editing ? all : all.filter((t, i) => i < COLLAPSED || value.includes(t));
  const hidden = all.length - visible.length;

  const toggle = (tag: string) => onChange(value.includes(tag) ? value.filter((t) => t !== tag) : [...value, tag]);
  const add = async () => {
    const tag = await addTag(text);
    if (!tag) return;
    // While editing the list a new tag is only added to it, otherwise it is also chosen for this recipe.
    if (!editing && !value.includes(tag)) onChange([...value, tag]);
    setText('');
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span id="tags-label" className="text-sm text-muted">
          Stichworte {value.length > 0 && <span>({value.length} gewählt)</span>}
        </span>
        <button
          type="button"
          onClick={() => setEditing(!editing)}
          aria-pressed={editing}
          className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-sm font-medium text-accent hover:underline"
        >
          {editing ? <Check size={16} aria-hidden /> : <Pencil size={16} aria-hidden />}
          {editing ? 'Fertig' : 'Stichworte bearbeiten'}
        </button>
      </div>
      {editing && <p className="text-sm text-muted">Neue Stichworte hinzufügen oder löschen. Löschen geht, solange kein Rezept das Stichwort hat.</p>}

      <div role="group" aria-labelledby="tags-label" className="flex flex-wrap gap-2">
        {visible.map((tag) => {
          if (editing) {
            const used = (counts?.get(tag) ?? 0) + (value.includes(tag) && !counts?.has(tag) ? 1 : 0);
            return used > 0 ? (
              <span key={tag} className={`${chip} bg-surface text-muted`} title="Wird in Rezepten verwendet">
                {tag}
                <span className="text-xs">({used})</span>
              </span>
            ) : (
              <button
                key={tag}
                type="button"
                aria-label={`Stichwort ${tag} löschen`}
                onClick={() => void deleteTag(tag)}
                className={`${chip} border border-dashed border-border bg-surface text-text hover:border-danger hover:text-danger`}
              >
                {tag}
                <X size={16} aria-hidden className="shrink-0" />
              </button>
            );
          }
          const on = value.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(tag)}
              className={`${chip} ${on ? 'bg-accent text-accent-contrast' : 'bg-surface text-text hover:bg-border'}`}
            >
              {on && <Check size={16} aria-hidden className="shrink-0" />}
              {tag}
            </button>
          );
        })}
        {!editing && (hidden > 0 || open) && (
          <button type="button" onClick={() => setOpen(!open)} className="min-h-11 rounded-full px-4 text-sm font-medium text-accent hover:underline">
            {open ? 'Weniger zeigen' : `Alle ${all.length} zeigen`}
          </button>
        )}
      </div>
      <div className="flex gap-2">
        <label className="min-w-0 flex-1">
          <span className="sr-only">Neues Stichwort</span>
          <input
            value={text}
            maxLength={MAX_TAG_LENGTH}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void add();
              }
            }}
            placeholder="Neues Stichwort"
            className={fieldClass}
          />
        </label>
        <button
          type="button"
          onClick={() => void add()}
          disabled={!normalizeTag(text)}
          className="inline-flex min-h-12 shrink-0 items-center gap-1 rounded-xl bg-surface-2 px-4 font-medium hover:bg-border disabled:opacity-50"
        >
          <Plus size={18} aria-hidden />
          Hinzufügen
        </button>
      </div>
    </div>
  );
}
