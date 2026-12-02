import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Plus } from 'lucide-react';
import { fieldClass } from '../ui/CookbookPicker';
import { MAX_TAG_LENGTH, allTags, normalizeTag, sortTags } from './tags';

/** Shown before "show all": enough for the presets and a few own tags. */
const COLLAPSED = 14;

/** Selection chips for all tags of the database, plus a field for a new one. */
export function TagPicker({ value, onChange }: { value: string[]; onChange: (tags: string[]) => void }) {
  const known = useLiveQuery(allTags, []) ?? [];
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);

  const all = sortTags([...known, ...value]);
  // Selected tags stay visible when collapsed.
  const visible = open ? all : all.filter((t, i) => i < COLLAPSED || value.includes(t));
  const hidden = all.length - visible.length;

  const toggle = (tag: string) => onChange(value.includes(tag) ? value.filter((t) => t !== tag) : [...value, tag]);
  const add = () => {
    const tag = normalizeTag(text);
    if (!tag) return;
    if (!value.includes(tag)) onChange([...value, tag]);
    setText('');
  };

  return (
    <div className="flex flex-col gap-2">
      <span id="tags-label" className="text-sm text-muted">
        Stichworte {value.length > 0 && <span>({value.length} gewählt)</span>}
      </span>
      <div role="group" aria-labelledby="tags-label" className="flex flex-wrap gap-2">
        {visible.map((tag) => {
          const on = value.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(tag)}
              className={`inline-flex min-h-11 max-w-full items-center gap-1 rounded-full px-4 text-sm font-medium break-all ${
                on ? 'bg-accent text-accent-contrast' : 'bg-surface text-text hover:bg-border'
              }`}
            >
              {on && <Check size={16} aria-hidden className="shrink-0" />}
              {tag}
            </button>
          );
        })}
        {(hidden > 0 || open) && (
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
                add();
              }
            }}
            placeholder="Neues Stichwort"
            className={fieldClass}
          />
        </label>
        <button
          type="button"
          onClick={add}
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
