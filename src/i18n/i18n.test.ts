import { describe, expect, it } from 'vitest';
import { detectLanguage } from './i18n';
import { LABELS } from './labels';

describe('detectLanguage', () => {
  it('uses the first supported system language', () => {
    expect(detectLanguage(['fr-FR', 'de-AT', 'en'], ['de', 'en'])).toBe('de');
    expect(detectLanguage(['en-GB'], ['de', 'en'])).toBe('en');
  });
  it('falls back to English, or to the first enabled language while English is not enabled', () => {
    expect(detectLanguage(['fr'], ['de', 'en'])).toBe('en');
    expect(detectLanguage([], ['de', 'en'])).toBe('en');
    expect(detectLanguage(['fr'], ['de'])).toBe('de');
  });
});

describe('labels', () => {
  it('every language labels every category, meal and unit', () => {
    const [first, ...rest] = Object.values(LABELS);
    for (const l of rest) {
      expect(Object.keys(l.categories)).toEqual(Object.keys(first!.categories));
      expect(Object.keys(l.units)).toEqual(Object.keys(first!.units));
      expect(Object.keys(l.meals)).toEqual(Object.keys(first!.meals));
    }
  });
});
