import { db } from '../db/db';
import { lang } from '../i18n/i18n';
import { TAG_PRESETS, normalizeTag, normalizeTags } from './presets';

export { MAX_TAG_LENGTH, TAG_PRESETS, normalizeTag, normalizeTags } from './presets';

/** Presets first (in their order), then everything else alphabetically. */
export function sortTags(tags: Iterable<string>, presets: readonly string[] = TAG_PRESETS[lang]): string[] {
  const set = new Set(tags);
  const first = presets.filter((t) => set.has(t));
  const rest = [...set].filter((t) => !presets.includes(t)).sort((a, b) => a.localeCompare(b, lang));
  return [...first, ...rest];
}

const META_KEY = 'tags';
/** Presets the user deleted. */
const HIDDEN_KEY = 'hiddenTags';

async function readList(key: string): Promise<string[]> {
  const value = (await db.meta.get(key))?.value;
  return Array.isArray(value) ? value.filter((t): t is string => typeof t === 'string') : [];
}
const storedTags = () => readList(META_KEY);
const hiddenTags = () => readList(HIDDEN_KEY);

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

/** Every tag of the database: presets (minus deleted ones), remembered tags and tags of all recipes. */
export async function allTags(): Promise<string[]> {
  const used = (await db.recipes.orderBy('tags').uniqueKeys()) as string[];
  const hidden = await hiddenTags();
  return sortTags([...TAG_PRESETS[lang].filter((t) => !hidden.includes(t)), ...(await storedTags()), ...used]);
}

/** How many recipes have each tag; tags without a recipe are missing. */
export async function tagCounts(): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  await db.recipes.each((r) => r.tags.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1)));
  return counts;
}

/** Adds a tag to the list without any recipe having it yet; brings back a deleted preset. Returns the tag as stored. */
export async function addTag(text: string): Promise<string | undefined> {
  const tag = normalizeTag(text);
  if (!tag) return undefined;
  await db.transaction('rw', db.meta, async () => {
    const hidden = await hiddenTags();
    if (hidden.includes(tag)) await db.meta.put({ key: HIDDEN_KEY, value: hidden.filter((t) => t !== tag) });
    const known = await storedTags();
    if (!TAG_PRESETS[lang].includes(tag) && !known.includes(tag)) await db.meta.put({ key: META_KEY, value: [...known, tag] });
  });
  return tag;
}

/** Removes a tag from the list. Only possible while no recipe has it: returns false otherwise. */
export async function deleteTag(tag: string): Promise<boolean> {
  return db.transaction('rw', db.meta, db.recipes, async () => {
    if ((await db.recipes.where('tags').equals(tag).count()) > 0) return false;
    await db.meta.put({ key: META_KEY, value: (await storedTags()).filter((t) => t !== tag) });
    const hidden = await hiddenTags();
    if (TAG_PRESETS[lang].includes(tag) && !hidden.includes(tag)) await db.meta.put({ key: HIDDEN_KEY, value: [...hidden, tag] });
    return true;
  });
}

/** Tags that at least one recipe has, for filtering. */
export async function usedTags(): Promise<string[]> {
  return sortTags((await db.recipes.orderBy('tags').uniqueKeys()) as string[]);
}
