import { describe, it, expect } from 'vitest';
import { isCorrect, shuffle } from './learning';

describe('answer checking', () => {
  it('accepts casing, whitespace, Unicode normalization and declared alternatives', () => {
    expect(isCorrect('  WAKE   UP ', ['wake up'])).toBe(true);
    expect(isCorrect('baggage', ['luggage', 'baggage'])).toBe(true);
    expect(isCorrect('ｃａｓｈ', ['cash'])).toBe(true);
    expect(isCorrect('', ['wake up'])).toBe(false);
    expect(isCorrect('wake', ['wake up'])).toBe(false);
  });
});
describe('shuffle', () => {
  it('preserves every item without mutating the source', () => {
    const input = [1, 2, 3, 4, 5];
    for (let i = 0; i < 20; i++) expect(shuffle(input).sort()).toEqual(input);
    expect(input).toEqual([1, 2, 3, 4, 5]);
  });
});
