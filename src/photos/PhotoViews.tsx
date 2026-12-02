import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Camera, Loader2, Trash2 } from 'lucide-react';
import type { Recipe } from '../db/db';
import { categoryColor } from '../ui/ui';
import { PhotoError, compressPhoto, removePhoto, savePhoto, usePhotoUrl, type PhotoData } from './photos';

/** Recipe tile in lists: the photo if there is one, otherwise the first letter on the category color. */
export function RecipeThumb({ recipe, className = 'size-14 rounded-xl text-xl' }: { recipe: Pick<Recipe, 'id' | 'title' | 'category' | 'photo'>; className?: string }) {
  const url = usePhotoUrl(recipe.id, recipe.photo, 'thumb');
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center overflow-hidden font-bold text-black/70 ${className}`}
      style={{ background: categoryColor(recipe.category) }}
    >
      {url ? <img src={url} alt="" className="size-full object-cover" /> : recipe.title.charAt(0)}
    </span>
  );
}

/** Hidden file input behind a button; shrinks the picked image and hands it on. */
export function PhotoButton({
  onPhoto,
  className,
  children,
  label,
}: {
  onPhoto: (data: PhotoData) => Promise<void> | void;
  className: string;
  children: ReactNode;
  label?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      await onPhoto(await compressPhoto(file));
    } catch (e) {
      setError(e instanceof PhotoError ? e.message : 'Das Foto konnte nicht gespeichert werden.');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  return (
    <>
      <button type="button" aria-label={label} disabled={busy} onClick={() => input.current?.click()} className={className}>
        {busy ? <Loader2 size={18} aria-hidden className="animate-spin" /> : <Camera size={18} aria-hidden />}
        {busy ? 'Foto wird verkleinert …' : children}
      </button>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => void pick(e.target.files?.[0])} data-testid="photo-input" />
      {error && (
        <p role="alert" className="rounded-lg bg-surface px-3 py-1 text-sm text-danger">
          {error}
        </p>
      )}
    </>
  );
}

const overlay = 'inline-flex min-h-11 items-center gap-2 rounded-full bg-black/55 px-4 text-sm font-semibold text-white backdrop-blur hover:bg-black/70';

/** Large photo on the recipe page, with change and remove; a cover-like placeholder without one. */
export function RecipePhoto({ recipe }: { recipe: Recipe }) {
  const url = usePhotoUrl(recipe.id, recipe.photo, 'full');
  const color = categoryColor(recipe.category);

  if (!recipe.photo) {
    return (
      <div
        className="relative flex aspect-[3/1] items-end justify-between overflow-hidden rounded-2xl p-3 md:aspect-[4/3]"
        style={{ background: `linear-gradient(140deg, ${color}, ${color}66)` }}
      >
        <span aria-hidden className="absolute -top-4 right-4 text-[7rem] leading-none font-black text-black/15 md:top-2 md:text-[9rem]">
          {recipe.title.charAt(0)}
        </span>
        <div className="relative flex flex-col items-start gap-1">
          <PhotoButton onPhoto={(data) => savePhoto(recipe.id, data)} className={overlay}>
            Foto hinzufügen
          </PhotoButton>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-surface shadow-lg">
        {url && <img src={url} alt={recipe.title} className="size-full object-cover" />}
        <div className="absolute right-3 bottom-3 left-3 flex flex-wrap justify-end gap-2">
          <PhotoButton onPhoto={(data) => savePhoto(recipe.id, data)} className={overlay}>
            Foto ändern
          </PhotoButton>
          <button type="button" aria-label="Foto entfernen" onClick={() => void removePhoto(recipe.id)} className={`${overlay} px-3`}>
            <Trash2 size={18} aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}

const fieldButton = 'inline-flex min-h-11 items-center gap-2 rounded-full bg-surface-2 px-4 text-sm font-medium hover:bg-border disabled:opacity-60';

/**
 * Photo in the editor. An existing recipe saves the photo right away (like on the recipe page);
 * a new recipe keeps it until it is saved, see `pending`.
 */
export function PhotoField({ recipe, pending, onPending }: { recipe?: Recipe; pending?: PhotoData; onPending: (data?: PhotoData) => void }) {
  const pendingUrl = usePendingUrl(pending);
  const has = recipe ? !!recipe.photo : !!pending;
  return (
    <div className="flex flex-col gap-1">
      <span className="text-sm text-muted">Foto</span>
      <div className="flex flex-wrap items-center gap-3">
        {recipe ? (
          <RecipeThumb recipe={recipe} className="size-24 rounded-2xl text-4xl" />
        ) : (
          <span aria-hidden className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-2xl bg-surface-2 text-muted">
            {pendingUrl ? <img src={pendingUrl} alt="" className="size-full object-cover" /> : <Camera size={28} />}
          </span>
        )}
        <div className="flex flex-col items-start gap-2">
          <PhotoButton onPhoto={(data) => (recipe ? savePhoto(recipe.id, data) : onPending(data))} className={fieldButton}>
            {has ? 'Foto ändern' : 'Foto hinzufügen'}
          </PhotoButton>
          {has && (
            <button type="button" onClick={() => (recipe ? void removePhoto(recipe.id) : onPending(undefined))} className={fieldButton}>
              <Trash2 size={18} aria-hidden />
              Foto entfernen
            </button>
          )}
        </div>
      </div>
      <span className="text-xs text-muted">Wird automatisch verkleinert, damit viele Rezepte mit Foto wenig Speicher brauchen.</span>
    </div>
  );
}

function usePendingUrl(pending?: PhotoData): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!pending || typeof URL.createObjectURL !== 'function') return setUrl(undefined);
    const made = URL.createObjectURL(new Blob([pending.thumb], { type: pending.type }));
    setUrl(made);
    return () => URL.revokeObjectURL(made);
  }, [pending]);
  return url;
}
