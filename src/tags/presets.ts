import { lang, type Lang } from '../i18n/i18n';

/** Suggested in the editor and named in the AI prompt; users and imports add their own. */
export const TAG_PRESETS: Record<Lang, string[]> = {
  de: ['vegetarisch', 'vegan', 'schnell', 'onepot', 'auflauf', 'low calorie', 'high protein', 'meal prep', 'glutenfrei', 'laktosefrei'],
  en: ['vegetarian', 'vegan', 'quick', 'onepot', 'casserole', 'low calorie', 'high protein', 'meal prep', 'gluten free', 'dairy free'],
};

export const MAX_TAG_LENGTH = 30;

/** "  High   Protein " → "high protein". Empty when nothing usable is left. */
export function normalizeTag(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().toLocaleLowerCase(lang).slice(0, MAX_TAG_LENGTH).trim();
}

export function normalizeTags(raw: readonly string[]): string[] {
  return [...new Set(raw.map(normalizeTag).filter(Boolean))];
}
