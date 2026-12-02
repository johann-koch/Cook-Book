import { useSyncExternalStore } from 'react';
import { MAX_CUSTOM_COLORS, STANDARD_COLORS, normalizeHex, readableAccent, textOn } from '../ui/colors';

export const THEMES = [
  { id: 'system', label: 'Wie das Gerät' },
  { id: 'light', label: 'Hell' },
  { id: 'dark', label: 'Dunkel' },
  { id: 'warm', label: 'Warm' },
  { id: 'contrast', label: 'Hoher Kontrast' },
] as const;
export type ThemeId = (typeof THEMES)[number]['id'];

/** Accent ids of older versions, mapped to the nearest standard color. */
const LEGACY_ACCENTS: Record<string, string> = { orange: '#c8553d', green: '#5fa36a', blue: '#6c9ab8', rose: '#c97b9b', violet: '#9b7bc9' };

/** Root font size; Tailwind sizes are in rem, so everything scales. */
export const FONT_SIZES = [
  { id: 'small', label: 'Klein', scale: '87.5%' },
  { id: 'normal', label: 'Normal', scale: '100%' },
  { id: 'large', label: 'Groß', scale: '112.5%' },
  { id: 'xlarge', label: 'Sehr groß', scale: '125%' },
] as const;
export type FontSizeId = (typeof FONT_SIZES)[number]['id'];

export const TONES = [
  { id: 'beep', label: 'Piepen' },
  { id: 'chime', label: 'Dreiklang' },
  { id: 'bell', label: 'Glocke' },
  { id: 'marimba', label: 'Marimba' },
  { id: 'alarm', label: 'Wecker' },
] as const;
export type ToneId = (typeof TONES)[number]['id'];

export const RING_INTERVALS = [15, 30, 60] as const;

export interface Settings {
  theme: ThemeId;
  /** Any color as #rrggbb; the shade shown is adjusted per theme for contrast. */
  accent: string;
  /** Own colors, offered for the accent and cookbook covers. */
  customColors: string[];
  fontSize: FontSizeId;
  tone: ToneId;
  /** Seconds between repeats of a finished timer. */
  ringEvery: (typeof RING_INTERVALS)[number];
  /** Beginner tips shown open instead of behind "Tipp anzeigen". */
  tipsOpen: boolean;
  /** Screen stays on in cooking mode and the trainer. */
  keepAwake: boolean;
  /** People for new week plans. */
  planServings: number;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'dark',
  accent: STANDARD_COLORS[0].hex,
  customColors: [],
  fontSize: 'normal',
  tone: 'beep',
  ringEvery: 15,
  tipsOpen: false,
  keepAwake: true,
  planServings: 2,
};

const STORAGE_KEY = 'settings';
const listeners = new Set<() => void>();
let cached: Settings | undefined;

const oneOf = <T,>(list: readonly { id: T }[], v: unknown, fallback: T): T => (list.some((x) => x.id === v) ? (v as T) : fallback);

/** Unknown or broken values fall back to the default, so old or edited storage never breaks the app. */
function sanitize(raw: unknown): Settings {
  const o = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_SETTINGS;
  const servings = Number(o.planServings);
  return {
    theme: oneOf(THEMES, o.theme, d.theme),
    accent: normalizeHex(LEGACY_ACCENTS[String(o.accent)] ?? String(o.accent ?? '')) ?? d.accent,
    customColors: Array.isArray(o.customColors)
      ? [...new Set(o.customColors.map((c) => normalizeHex(String(c))).filter((c): c is string => !!c))].slice(0, MAX_CUSTOM_COLORS)
      : d.customColors,
    fontSize: oneOf(FONT_SIZES, o.fontSize, d.fontSize),
    tone: oneOf(TONES, o.tone, d.tone),
    ringEvery: (RING_INTERVALS as readonly number[]).includes(o.ringEvery as number) ? (o.ringEvery as Settings['ringEvery']) : d.ringEvery,
    tipsOpen: typeof o.tipsOpen === 'boolean' ? o.tipsOpen : d.tipsOpen,
    keepAwake: typeof o.keepAwake === 'boolean' ? o.keepAwake : d.keepAwake,
    planServings: Number.isInteger(servings) && servings >= 1 && servings <= 20 ? servings : d.planServings,
  };
}

export function getSettings(): Settings {
  if (!cached) {
    let raw: unknown;
    try {
      raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    } catch {
      raw = null;
    }
    cached = sanitize(raw);
  }
  return cached;
}

export function updateSettings(patch: Partial<Settings>): void {
  cached = sanitize({ ...getSettings(), ...patch });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cached));
  applyAppearance();
  listeners.forEach((l) => l());
}

/** Reads the stored settings again, e.g. after another tab changed them. */
export function reloadSettings(): void {
  cached = undefined;
  applyAppearance();
  listeners.forEach((l) => l());
}

/** Back to defaults; used by tests. */
export function resetSettings(): void {
  cached = undefined;
  localStorage.removeItem(STORAGE_KEY);
  applyAppearance();
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSettings(): Settings {
  return useSyncExternalStore(subscribe, getSettings, getSettings);
}

const systemDark = () => typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;

/** The theme actually shown: "system" resolves to light or dark. */
export function resolvedTheme(s: Settings = getSettings()): Exclude<ThemeId, 'system'> {
  return s.theme === 'system' ? (systemDark() ? 'dark' : 'light') : s.theme;
}

/** Writes theme, accent and font size to <html>; index.css does the rest. */
export function applyAppearance(): void {
  if (typeof document === 'undefined') return;
  const s = getSettings();
  const theme = resolvedTheme(s);
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.dataset.mode = theme === 'light' || theme === 'warm' ? 'light' : 'dark';
  root.style.fontSize = FONT_SIZES.find((f) => f.id === s.fontSize)!.scale;
  const css = getComputedStyle(root);
  const dark = root.dataset.mode === 'dark';
  const bg = css.getPropertyValue('--c-bg').trim();
  // Normalized: the build shortens colors (#ffffff -> #fff).
  const surfaces = [bg, css.getPropertyValue('--c-surface').trim()].map((c) => normalizeHex(c)).filter((c): c is string => !!c);
  const accent = readableAccent(s.accent, surfaces.length ? surfaces : [dark ? '#1d1d1d' : '#ffffff'], dark);
  root.style.setProperty('--c-accent', accent);
  root.style.setProperty('--c-accent-contrast', textOn(accent));
  // Browser and system bars follow the background.
  if (bg) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
}

/** Call once at start: applies the stored look and follows the system when "system" is chosen. */
export function initAppearance(): void {
  applyAppearance();
  window.addEventListener('storage', (e) => e.key === STORAGE_KEY && reloadSettings());
  if (typeof matchMedia !== 'function') return;
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
    if (getSettings().theme === 'system') applyAppearance();
  });
}
