import { ShareButton } from '../share/ShareButton';
import { exportPlan } from '../share/package';
import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useParams } from 'react-router-dom';
import { Check, Copy, MessageSquareText, Plus, RotateCcw, X } from 'lucide-react';
import { db } from '../db/db';
import { daysSummary } from '../plans/days';
import { fieldClass } from '../ui/CookbookPicker';
import { copyText } from '../ui/clipboard';
import { BackButton, Empty, Page } from '../ui/ui';
import { addManualItem, removeManualItem, resetChecks, setChecked } from './actions';
import { aisleOf, buildShoppingList, shoppingText } from './list';
import { AISLES, AISLE_ORDER, type Aisle } from '../ingredients/ingredients';

interface Row {
  id: string;
  key: string;
  name: string;
  quantity: string;
  detail?: string;
  checked: boolean;
  manual: boolean;
  staple?: boolean;
  aisle: Aisle;
  /** Database id of a manual item, for deleting it. */
  itemId?: number;
}

export function ShoppingPage() {
  const id = Number(useParams().id);
  const plan = useLiveQuery(async () => (await db.plans.get(id)) ?? null, [id]);
  const entries = useLiveQuery(() => db.planEntries.where('planId').equals(id).toArray(), [id]);
  const recipes = useLiveQuery(async () => new Map((await db.recipes.toArray()).map((r) => [r.id, r])), []);
  const items = useLiveQuery(() => db.shopping.where('planId').equals(id).toArray(), [id]);
  const [text, setText] = useState('');
  const [shared, setShared] = useState<string | null>(null);

  const { open, staples, done } = useMemo(() => {
    if (!plan || !entries || !recipes || !items) return { open: [], staples: [], done: [] };
    const checked = new Set(items.filter((i) => !i.manual && i.checked).map((i) => i.key));
    const generated: Row[] = buildShoppingList(plan, entries, recipes).map((l) => ({
      id: `g:${l.key}`,
      key: l.key,
      name: l.name,
      quantity: l.quantity,
      detail: l.recipes.join(', '),
      checked: checked.has(l.key),
      manual: false,
      staple: l.staple,
      aisle: l.aisle,
    }));
    const manual: Row[] = items
      .filter((i) => i.manual)
      .map((i) => ({ id: `m:${i.id}`, key: i.key, name: i.key, quantity: '', detail: 'Eigener Eintrag', checked: i.checked, manual: true, itemId: i.id, aisle: aisleOf(i.key) }));
    const all = [...generated, ...manual].sort((a, b) => AISLE_ORDER.indexOf(a.aisle) - AISLE_ORDER.indexOf(b.aisle) || a.name.localeCompare(b.name, 'de'));
    return {
      open: all.filter((r) => !r.checked && !r.staple),
      staples: all.filter((r) => !r.checked && r.staple),
      done: all.filter((r) => r.checked),
    };
  }, [plan, entries, recipes, items]);

  if (plan === undefined) return null;
  if (plan === null)
    return (
      <Page>
        <BackButton fallback="/plaene" />
        <Empty>Wochenplan nicht gefunden.</Empty>
      </Page>
    );

  const title = `Einkaufsliste: ${plan.name}`;
  const toggle = (r: Row) => void setChecked(plan.id, r.key, r.manual, !r.checked);
  const add = (e: FormEvent) => {
    e.preventDefault();
    void addManualItem(plan.id, text);
    setText('');
  };
  const share = async () => {
    const body = shoppingText(title, [...open, ...staples]);
    if (navigator.share) {
      try {
        await navigator.share({ title, text: body });
        return;
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
      }
    }
    setShared((await copyText(body)) ? 'Liste kopiert. Du kannst sie jetzt in eine Nachricht oder Notiz einfügen.' : 'Kopieren hat nicht geklappt.');
  };
  const total = open.length + staples.length + done.length;

  return (
    <Page>
      <BackButton fallback={`/plan/${plan.id}`} />
      <header className="mt-2 mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-muted">Einkaufsliste</p>
          <h1 className="text-3xl font-bold tracking-tight break-words">{plan.name}</h1>
          <p className="text-sm text-muted">
            {daysSummary(plan.days)} · {open.length + staples.length} offen{done.length ? ` · ${done.length} erledigt` : ''}
          </p>
        </div>
        {total > 0 && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void share()}
              className="flex min-h-11 items-center gap-2 rounded-full bg-accent px-5 font-semibold text-accent-contrast hover:brightness-110"
            >
              {typeof navigator.share === 'function' ? <MessageSquareText size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
              {typeof navigator.share === 'function' ? 'Als Text teilen' : 'Als Text kopieren'}
            </button>
            <ShareButton
              load={() => exportPlan(plan.id, 'shopping')}
              label="Teilen"
              className="flex min-h-11 items-center gap-2 rounded-full bg-surface-2 px-4 font-medium hover:bg-border disabled:opacity-50"
            />
          </div>
        )}
      </header>
      {shared && (
        <p role="status" className="mb-4 rounded-xl bg-surface-2 p-3 text-sm">
          {shared}
        </p>
      )}

      <form onSubmit={add} className="mb-6 flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Etwas hinzufügen, z. B. Spülmittel"
          aria-label="Eigener Eintrag"
          className={`${fieldClass} min-w-0 flex-1`}
        />
        <button type="submit" disabled={!text.trim()} aria-label="Hinzufügen" className="grid size-12 shrink-0 place-items-center rounded-xl bg-surface-2 hover:bg-border disabled:opacity-40">
          <Plus size={20} aria-hidden />
        </button>
      </form>

      {total === 0 && (
        <Empty>
          Noch nichts einzukaufen. Trag im{' '}
          <Link to={`/plan/${plan.id}`} className="text-accent underline">
            Wochenplan
          </Link>{' '}
          Rezepte ein, dann erscheinen hier die Zutaten.
        </Empty>
      )}

      {open.length > 0 && (
        <Section title="Einkaufen" count={open.length}>
          {AISLE_ORDER.map((aisle) => {
            const rows = open.filter((r) => r.aisle === aisle);
            if (!rows.length) return null;
            return (
              <li key={aisle} className="contents">
                <h3 className="col-span-full mt-3 flex items-center gap-2 text-sm font-semibold first:mt-0">
                  {AISLES[aisle]}
                  <span className="h-px flex-1 bg-border" aria-hidden />
                </h3>
                <ul className="col-span-full grid gap-1 lg:grid-cols-2">
                  {rows.map((r) => (
                    <Item key={r.id} row={r} onToggle={toggle} />
                  ))}
                </ul>
              </li>
            );
          })}
        </Section>
      )}
      {staples.length > 0 && (
        <Section title="Vorrat prüfen" hint="Hast du meistens da. Abhaken, wenn genug im Haus ist." count={staples.length}>
          {staples.map((r) => (
            <Item key={r.id} row={r} onToggle={toggle} />
          ))}
        </Section>
      )}
      {done.length > 0 && (
        <Section title="Erledigt" count={done.length}>
          {done.map((r) => (
            <Item key={r.id} row={r} onToggle={toggle} />
          ))}
          <li>
            <button
              type="button"
              onClick={() => void resetChecks(plan.id)}
              className="mt-2 flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm text-muted hover:bg-surface-2 hover:text-text"
            >
              <RotateCcw size={16} aria-hidden />
              Alle Haken entfernen
            </button>
          </li>
        </Section>
      )}
    </Page>
  );
}

function Section({ title, hint, count, children }: { title: string; hint?: string; count: number; children: ReactNode }) {
  const id = `sec-${title}`;
  return (
    <section aria-labelledby={id} className="mb-6">
      <h2 id={id} className="text-sm font-semibold tracking-wide text-muted uppercase">
        {title} <span className="font-normal">({count})</span>
      </h2>
      {hint && <p className="text-sm text-muted">{hint}</p>}
      <ul className="mt-2 grid gap-1 lg:grid-cols-2">{children}</ul>
    </section>
  );
}

function Item({ row, onToggle }: { row: Row; onToggle: (r: Row) => void }) {
  return (
    <li className="flex min-w-0 items-stretch gap-1 rounded-xl bg-surface">
      <button
        type="button"
        role="checkbox"
        aria-checked={row.checked}
        aria-label={[row.quantity, row.name].filter(Boolean).join(' ') + (row.detail ? `, ${row.detail}` : '')}
        onClick={() => onToggle(row)}
        className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-surface-2"
      >
        <span
          aria-hidden
          className={`grid size-6 shrink-0 place-items-center rounded-md border-2 ${row.checked ? 'border-accent bg-accent text-accent-contrast' : 'border-border'}`}
        >
          {row.checked && <Check size={16} strokeWidth={3} />}
        </span>
        <span className={`min-w-0 flex-1 ${row.checked ? 'text-muted line-through' : ''}`}>
          <span className="block break-words">
            {row.quantity && <span className="font-semibold">{row.quantity} </span>}
            {row.name}
          </span>
          {row.detail && <span className="block truncate text-xs text-muted no-underline">{row.detail}</span>}
        </span>
      </button>
      {row.manual && (
        <button
          type="button"
          aria-label={`${row.name} löschen`}
          onClick={() => void removeManualItem(row.itemId!)}
          className="grid w-12 shrink-0 place-items-center rounded-xl text-muted hover:bg-surface-2 hover:text-text"
        >
          <X size={18} aria-hidden />
        </button>
      )}
    </li>
  );
}
