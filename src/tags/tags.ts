import { db } from '../db/db';
import { lang } from '../i18n/i18n';
import { TAG_PRESETS, normalizeTags } from './presets';

export { MAX_TAG_LENGTH, TAG_PRESETS, normalizeTag, normalizeTags } from './presets';

/** Presets first (in their order), then everything else alphabetically. */
export function sortTags(tags: Iterable<string>, presets: readonly string[] = TAG_PRESETS[lang]): string[] {
  const set = new Set(tags);
  const first = presets.filter((t) => set.has(t));
  const rest = [...set].filter((t) => !presets.includes(t)).sort((a, b) => a.localeCompare(b, lang));
  return [...first, ...rest];
}

const META_KEY = 'tags';

async function storedTags(): Promise<string[]> {
  const value = (await db.meta.get(META_KEY))?.value;
  return Array.isArray(value) ? value.filter((t): t is string => typeof t === 'string') : [];
}

/**
 * Keeps tags known database-wide, also after the last recipe using them is deleted.
 * Called wherever recipes are written (editor, AI import, file import).
 */
export async function rememberTags(tags: readonly string[]): Promise<void> {
  const presets = TAG_PRESETS[lang];
  const known = await storedTags();
  const fresh = normalizeTags(tags).filter((t) => !presets.includes(t) && !known.includes(t));
  if (fresh.length) await db.meta.put({ key: META_KEY, value: [...known, ...fresh] });
}

/** Every tag of the database: presets, remembered tags and tags of all recipes. */
export async function allTags(): Promise<string[]> {
  const used = (await db.recipes.orderBy('tags').uniqueKeys()) as string[];
  return sortTags([...TAG_PRESETS[lang], ...(await storedTags()), ...used]);
}

/** Tags that at least one recipe has, for filtering. */
export async function usedTags(): Promise<string[]> {
  return sortTags((await db.recipes.orderBy('tags').uniqueKeys()) as string[]);
}
