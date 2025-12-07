import { describe, expect, it } from 'vitest';

import { collapseWhitespace, normalizeForCompare } from './nameNormalization';

describe('nameNormalization', () => {
  describe('collapseWhitespace', () => {
    it('trims leading and trailing whitespace', () => {
      expect(collapseWhitespace('  Pantry ')).toBe('Pantry');
    });

    it('collapses multiple spaces inside the string', () => {
      expect(collapseWhitespace('Fresh   Fruits  and   Veg')).toBe('Fresh Fruits and Veg');
    });

    it('handles tabs and newlines', () => {
      expect(collapseWhitespace('\tFrozen\nMeals\t')).toBe('Frozen Meals');
    });
  });

  describe('normalizeForCompare', () => {
    it('lowercases and collapses whitespace', () => {
      expect(normalizeForCompare('  Dairy  Products ')).toBe('dairy products');
    });

    it('handles already normalized values', () => {
      expect(normalizeForCompare('bakery')).toBe('bakery');
    });
  });
});
