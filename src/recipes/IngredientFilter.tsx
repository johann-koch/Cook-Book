import { useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import type { Recipe } from '../db/db';
import { AISLES } from '../ingredients/ingredients';
import { Sheet } from '../ui/Sheet';
import { filterRecipes, ingredientOptions, type IngredientOption } from './search';

const norm = (s: string) => s.toLocaleLowerCase('de-DE');

/**
 * Picks ingredients for the recipe search. Only ingredients that occur together with the ones already chosen
 * are offered, each with the number of recipes that would remain.
 */
export function IngredientFilter({
  recipes,
  chosen,
  onChange,
  onClose,
}: {
  recipes: Recipe[];
  chosen: string[];
  onChange: (ingredients: string[]) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState('');
  const matching = useMemo(() => filterRecipes(recipes, '', undefined, [], chosen), [recipes, chosen]);
  const { groups, aisles } = useMemo(() => ingredientOptions(matching), [matching]);
  const fits = (o: IngredientOption) => !text.trim() || norm(o.term).includes(norm(text.trim()));
  const toggle = (term: string) => onChange(chosen.includes(term) ? chosen.filter((t) => t !== term) : [...chosen, term]);

  const chips = (options: IngredientOption[]) =>
    options.map((o) => {
      const on = chosen.includes(o.term);
      return (
        <button
          key={o.term}
          type="button"
          aria-pressed={on}
          onClick={() => toggle(o.term)}
          className={`inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full px-4 text-sm font-medium break-words ${
            on ? 'bg-accent text-accent-contrast' : 'bg-surface-2 text-text hover:bg-border'
          }`}
        >
          {on && <Check size={16} aria-hidden className="shrink-0" />}
          {o.term}
          {!on && <span className="text-xs font-normal text-muted">{o.count}</span>}
        </button>
      );
    });

  const all: [string, IngredientOption[]][] = [['Gruppen', groups], ...aisles.map(([a, options]): [string, IngredientOption[]] => [AISLES[a], options])];
  // Chosen ingredients are shown on top; the rest is narrowed by the search text.
  const sections = all
    .map(([title, options]): [string, IngredientOption[]] => [title, options.filter((o) => fits(o) && !chosen.includes(o.term))])
    .filter(([, options]) => options.length > 0);

  return (
    <Sheet
      title="Nach Zutaten suchen"
      onClose={onClose}
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2">
          {chosen.length > 0 && (
            <button type="button" onClick={() => onChange([])} className="min-h-11 rounded-full px-4 text-sm font-medium text-muted hover:text-text">
              Zurücksetzen
            </button>
          )}
          <button type="button" onClick={onClose} className="min-h-11 rounded-full bg-accent px-5 font-semibold text-accent-contrast hover:brightness-110">
            {matching.length === 1 ? '1 Rezept anzeigen' : `${matching.length} Rezepte anzeigen`}
          </button>
        </div>
      }
    >
      <p className="mb-3 text-sm text-muted">Alle gewählten Zutaten müssen im Rezept vorkommen. Die Zahl sagt, wie viele Rezepte dann übrig bleiben.</p>
      <label className="relative mb-4 block">
        <span className="sr-only">Zutat suchen</span>
        <Search size={18} aria-hidden className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Zutat suchen, z. B. Schlagsahne"
          className="min-h-12 w-full rounded-full border border-border bg-surface pr-4 pl-11 text-base outline-none focus:border-accent"
        />
      </label>
      {chosen.length > 0 && (
        <section className="mb-4" aria-label="Gewählt">
          <div className="flex flex-wrap gap-2">{chips(chosen.map((term) => ({ term, count: matching.length })))}</div>
        </section>
      )}
      {sections.map(([title, options]) => (
        <section key={title} className="mb-4">
          <h3 className="mb-2 text-sm font-semibold text-muted">{title}</h3>
          <div role="group" aria-label={title} className="flex flex-wrap gap-2">
            {chips(options)}
          </div>
        </section>
      ))}
      {sections.length === 0 && <p className="text-sm text-muted">Keine passende Zutat.</p>}
    </Sheet>
  );
}
