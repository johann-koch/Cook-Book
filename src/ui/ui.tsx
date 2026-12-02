import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { CATEGORY_LABEL, DIFFICULTY_LABEL, totalMinutes, type Category, type Recipe } from '../db/db';
import { formatMinutes } from '../recipes/format';

/** Page frame: fluid padding that grows with the screen, capped reading width. */
export function Page({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className={`mx-auto w-full px-4 pt-4 pb-10 sm:px-6 sm:pt-6 lg:px-10 ${wide ? 'max-w-7xl' : 'max-w-5xl'}`}>{children}</div>
  );
}

export function BackButton({ fallback = '/' }: { fallback?: string }) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => (window.history.length > 1 ? navigate(-1) : navigate(fallback))}
      className="-ml-3 flex min-h-11 items-center gap-1 rounded-xl px-2 text-muted hover:text-text"
    >
      <ChevronLeft size={22} aria-hidden />
      Zurück
    </button>
  );
}

const CATEGORY_COLOR: Record<Category, string> = {
  breakfast: '#e9b44c',
  starter: '#7fb069',
  soup: '#e07a3f',
  salad: '#5fa36a',
  main: '#c8553d',
  side: '#a98b5d',
  dessert: '#c97b9b',
  baking: '#b8865b',
  snack: '#6c9ab8',
  drink: '#4f9fa3',
};
/** "1 Rezept", "3 Rezepte". */
export const recipeCount = (n: number) => (n === 1 ? '1 Rezept' : `${n} Rezepte`);

export const categoryColor = (c: Category) => CATEGORY_COLOR[c] ?? '#888';

export function RecipeMeta({ recipe }: { recipe: Recipe }) {
  return (
    <span className="text-sm text-muted">
      {CATEGORY_LABEL[recipe.category]} · {formatMinutes(totalMinutes(recipe))} · {DIFFICULTY_LABEL[recipe.difficulty]}
    </span>
  );
}

export function RecipeRow({ recipe }: { recipe: Recipe }) {
  return (
    // min-w-0: in a grid, a long title would otherwise widen the column past the screen.
    <li className="min-w-0">
      <Link to={`/rezept/${recipe.id}`} className="flex min-h-16 items-center gap-4 rounded-xl px-2 py-2 hover:bg-surface">
        <span
          aria-hidden
          className="grid size-12 shrink-0 place-items-center rounded-lg text-lg font-bold text-black/70"
          style={{ background: categoryColor(recipe.category) }}
        >
          {recipe.title.charAt(0)}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate font-medium">{recipe.title}</span>
          <RecipeMeta recipe={recipe} />
        </span>
      </Link>
    </li>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-border p-6 text-center text-muted">{children}</p>;
}
