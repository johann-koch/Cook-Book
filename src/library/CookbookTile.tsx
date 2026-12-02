import { Link } from 'react-router-dom';
import { Heart, Pin } from 'lucide-react';
import type { Cookbook } from '../db/db';
import { recipeCount } from '../ui/ui';
import { textOn } from '../ui/colors';

/** Album-style cover with title and recipe count, used in the library and on the start page. */
export function CookbookTile({ book, count }: { book: Cookbook; count: number }) {
  return (
    <Link to={`/kochbuch/${book.id}`} className="group flex flex-col gap-2 rounded-xl">
      <span
        className="relative flex aspect-square items-end rounded-xl p-3 text-lg leading-tight font-bold shadow-lg transition-transform group-hover:scale-[1.02]"
        // Title color follows the cover, so dark and light own colors stay readable.
        style={{ background: `linear-gradient(140deg, ${book.color}, ${book.color}99)`, color: textOn(book.color) }}
      >
        {book.pinned && <Pin size={18} aria-label="angepinnt" fill="currentColor" className="absolute top-3 right-3 opacity-70" />}
        {book.title}
      </span>
      <span className="flex flex-col">
        <span className="truncate font-medium">{book.title}</span>
        <span className="text-sm text-muted">{recipeCount(count)}</span>
      </span>
    </Link>
  );
}

/** The built-in favorites collection, always first in the library (like "liked songs"). */
export function FavoritesTile({ count }: { count: number }) {
  return (
    <Link to="/favoriten" className="group flex flex-col gap-2 rounded-xl">
      <span className="relative flex aspect-square items-center justify-center rounded-xl bg-gradient-to-br from-accent to-accent/50 text-accent-contrast shadow-lg transition-transform group-hover:scale-[1.02]">
        <Heart size={48} aria-hidden fill="currentColor" />
      </span>
      <span className="flex flex-col">
        <span className="truncate font-medium">Favoriten</span>
        <span className="text-sm text-muted">{recipeCount(count)}</span>
      </span>
    </Link>
  );
}

export const TILE_GRID = 'grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-4 sm:grid-cols-[repeat(auto-fill,minmax(10rem,1fr))]';
