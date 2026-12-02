import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { createCookbook } from '../db/actions';

/** 'none' = no cookbook, 'new' = create one with `newTitle`, number = existing id. */
export type CookbookChoice = { value: number | 'none' | 'new'; newTitle: string };

export async function resolveCookbook(choice: CookbookChoice): Promise<number | undefined> {
  if (choice.value === 'none') return undefined;
  if (choice.value === 'new') return createCookbook(choice.newTitle);
  return choice.value;
}

export const isChoiceValid = (c: CookbookChoice) => c.value !== 'new' || c.newTitle.trim().length > 0;

export const fieldClass =
  'min-h-12 w-full rounded-xl border border-border bg-surface px-4 text-base outline-none focus:border-accent';

export function CookbookPicker({ choice, onChange }: { choice: CookbookChoice; onChange: (c: CookbookChoice) => void }) {
  const books = useLiveQuery(() => db.cookbooks.orderBy('title').toArray(), []);
  return (
    <div className="flex flex-col gap-2">
      <label className="flex flex-col gap-1">
        <span className="text-sm text-muted">Kochbuch</span>
        <select
          value={String(choice.value)}
          onChange={(e) => {
            const v = e.target.value;
            onChange({ ...choice, value: v === 'none' || v === 'new' ? v : Number(v) });
          }}
          className={fieldClass}
        >
          {books?.map((b) => (
            <option key={b.id} value={b.id}>
              {b.title}
            </option>
          ))}
          <option value="none">Ohne Kochbuch</option>
          <option value="new">Neues Kochbuch …</option>
        </select>
      </label>
      {choice.value === 'new' && (
        <label className="flex flex-col gap-1">
          <span className="text-sm text-muted">Name des neuen Kochbuchs</span>
          <input
            value={choice.newTitle}
            onChange={(e) => onChange({ ...choice, newTitle: e.target.value })}
            placeholder="z. B. Jamie Oliver – 5 Zutaten"
            className={fieldClass}
            autoFocus
          />
        </label>
      )}
    </div>
  );
}
