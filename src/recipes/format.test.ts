import { describe, expect, it } from 'vitest';
import { formatAmount, formatMinutes, formatQuantity, groupIngredients } from './format';

describe('formatAmount', () => {
  it('uses fractions for count units', () => {
    expect(formatAmount(0.5, 'tsp')).toBe('½');
    expect(formatAmount(1.5, 'tbsp')).toBe('1 ½');
    expect(formatAmount(0.75, 'pc')).toBe('¾');
    expect(formatAmount(2, 'pc')).toBe('2');
    expect(formatAmount(1.97, 'pc')).toBe('2');
  });
  it('rounds weights and volumes', () => {
    expect(formatAmount(333.33, 'g')).toBe('335');
    expect(formatAmount(66.6, 'ml')).toBe('67');
    expect(formatAmount(2.5, 'kg')).toBe('2,5');
  });
});

describe('formatQuantity', () => {
  it('scales by factor', () => {
    expect(formatQuantity({ amount: 200, unit: 'g' }, 2)).toBe('400 g');
    expect(formatQuantity({ amount: 1, unit: 'tsp' }, 0.5)).toBe('½ TL');
  });
  it('handles missing amount', () => {
    expect(formatQuantity({})).toBe('');
    expect(formatQuantity({ unit: 'etwas' })).toBe('etwas');
  });
});

describe('formatMinutes', () => {
  it('formats', () => {
    expect(formatMinutes(25)).toBe('25 Min.');
    expect(formatMinutes(60)).toBe('1 Std.');
    expect(formatMinutes(245)).toBe('4 Std. 5 Min.');
  });
});

describe('groupIngredients', () => {
  it('keeps order and groups', () => {
    const g = groupIngredients([{ name: 'a' }, { name: 'b', group: 'X' }, { name: 'c' }]);
    expect(g).toEqual([
      { group: undefined, items: [{ name: 'a' }, { name: 'c' }] },
      { group: 'X', items: [{ name: 'b', group: 'X' }] },
    ]);
  });
});
