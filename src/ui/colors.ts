/** Standard colors: the cookbook cover colors, also offered as app accent. */
export const STANDARD_COLORS = [
  { hex: '#c8553d', name: 'Rot' },
  { hex: '#e9b44c', name: 'Gelb' },
  { hex: '#5fa36a', name: 'Grün' },
  { hex: '#6c9ab8', name: 'Blau' },
  { hex: '#c97b9b', name: 'Rosa' },
  { hex: '#b8865b', name: 'Braun' },
  { hex: '#4f9fa3', name: 'Türkis' },
  { hex: '#9b7bc9', name: 'Lila' },
] as const;

export const MAX_CUSTOM_COLORS = 16;

/** "#AbC", "abc", "#aabbcc" -> "#aabbcc"; anything else -> undefined. */
export function normalizeHex(input: string): string | undefined {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(input.trim());
  if (!m) return undefined;
  const h = m[1]!.toLowerCase();
  return '#' + (h.length === 3 ? [...h].map((c) => c + c).join('') : h);
}

type Rgb = [number, number, number];
const toRgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const toHex = (rgb: Rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

/** WCAG relative luminance. */
export function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}

const mix = (hex: string, target: Rgb, t: number) => toHex(toRgb(hex).map((v, i) => v + (target[i]! - v) * t) as Rgb);

/**
 * Any color made readable as text and buttons on the given backgrounds:
 * lightened on dark themes, darkened on light ones, as little as needed (contrast >= 4.5).
 */
export function readableAccent(hex: string, backgrounds: string[], dark: boolean): string {
  const target: Rgb = dark ? [255, 255, 255] : [0, 0, 0];
  for (let t = 0; t <= 1; t += 0.05) {
    const c = mix(hex, target, t);
    if (Math.min(...backgrounds.map((bg) => contrast(c, bg))) >= 4.5) return c;
  }
  return toHex(target);
}

/** Near-black or white, whichever reads better on the color. */
export const textOn = (hex: string) => (contrast(hex, '#ffffff') >= contrast(hex, '#141414') ? '#ffffff' : '#141414');

/** A plan's cover color; plans from before colors existed get one from their id (first plan: blue). */
export const planColor = (plan: { id: number; color?: string }) => plan.color ?? STANDARD_COLORS[(plan.id + 2) % STANDARD_COLORS.length]!.hex;
