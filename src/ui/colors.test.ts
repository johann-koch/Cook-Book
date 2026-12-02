import { describe, expect, it } from 'vitest';
import { contrast, normalizeHex, readableAccent, textOn } from './colors';

describe('colors', () => {
  it('normalizes color codes', () => {
    expect(normalizeHex('#ABC')).toBe('#aabbcc');
    expect(normalizeHex(' 1e90ff ')).toBe('#1e90ff');
    expect(normalizeHex('#12345')).toBeUndefined();
    expect(normalizeHex('rot')).toBeUndefined();
  });

  it('makes any color readable on dark and light themes', () => {
    for (const color of ['#000000', '#ffffff', '#e9b44c', '#1e3a8a', '#c8553d']) {
      expect(contrast(readableAccent(color, ['#121212', '#1d1d1d'], true), '#1d1d1d')).toBeGreaterThanOrEqual(4.5);
      expect(contrast(readableAccent(color, ['#f3eadb', '#fbf5ea'], false), '#f3eadb')).toBeGreaterThanOrEqual(4.5);
    }
    expect(readableAccent('#c8553d', ['#faf8f5', '#ffffff'], false)).not.toBe('#000000');
    // A color that is already readable stays as it is.
    expect(readableAccent('#ff8a4c', ['#121212'], true)).toBe('#ff8a4c');
  });

  it('chooses dark or white text for a color', () => {
    expect(textOn('#e9b44c')).toBe('#141414');
    expect(textOn('#1e3a8a')).toBe('#ffffff');
  });
});
