export const LANGUAGES = ['de', 'en'] as const;
export type Lang = (typeof LANGUAGES)[number];

/**
 * Languages the UI is translated into. English follows in the translation phase;
 * until then detection resolves to German.
 */
export const ENABLED_LANGUAGES: readonly Lang[] = ['de'];
export const FALLBACK_LANGUAGE: Lang = 'en';

const STORAGE_KEY = 'lang';

/** System language if supported, otherwise English; English itself falls back to the first enabled language. */
export function detectLanguage(preferred: readonly string[], enabled: readonly Lang[] = ENABLED_LANGUAGES): Lang {
  for (const tag of preferred) {
    const base = tag.toLowerCase().split('-')[0] as Lang;
    if (enabled.includes(base)) return base;
  }
  return enabled.includes(FALLBACK_LANGUAGE) ? FALLBACK_LANGUAGE : enabled[0]!;
}

function resolveLanguage(): Lang {
  const stored = typeof localStorage !== 'undefined' ? (localStorage.getItem(STORAGE_KEY) as Lang | null) : null;
  if (stored && ENABLED_LANGUAGES.includes(stored)) return stored;
  const preferred = typeof navigator !== 'undefined' ? (navigator.languages ?? [navigator.language]) : [];
  return detectLanguage(preferred);
}

/** Fixed for the lifetime of the page; changing it stores the choice and reloads. */
export const lang: Lang = resolveLanguage();

export function setLanguage(next: Lang): void {
  localStorage.setItem(STORAGE_KEY, next);
  window.location.reload();
}

if (typeof document !== 'undefined') document.documentElement.lang = lang;
