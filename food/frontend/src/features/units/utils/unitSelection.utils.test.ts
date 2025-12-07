import { describe, expect, it } from 'vitest';

import {
  buildUnitSelectionValue,
  computeGramsFromQuantity,
  GRAMS_SELECTION,
  parseUnitSelectionValue,
  normalizeUnitOptions,
} from './unitSelection.utils';

describe('unit selection utilities', () => {
  describe('buildUnitSelectionValue', () => {
    it('normalizes grams per unit strings when building selection values', () => {
      const selection = buildUnitSelectionValue('package', '200.0');
      expect(selection).toBe('package:200');
    });

    it('falls back to grams selection for missing unit type', () => {
      expect(buildUnitSelectionValue(null, '100.5')).toBe(GRAMS_SELECTION);
    });

    it('handles undefined unit type', () => {
      expect(buildUnitSelectionValue(undefined, 50)).toBe(GRAMS_SELECTION);
    });
  });

  describe('parseUnitSelectionValue', () => {
    it('parses normalized unit selections with trailing decimals', () => {
      const parsed = parseUnitSelectionValue('package:200.0');
      expect(parsed).toEqual({ unitTypeId: 'package', gramsPerUnit: 200 });
    });

    it('returns grams defaults for grams selection', () => {
      const parsed = parseUnitSelectionValue(GRAMS_SELECTION);
      expect(parsed).toEqual({ unitTypeId: null, gramsPerUnit: 1 });
    });

    it('handles empty string', () => {
      const parsed = parseUnitSelectionValue('');
      expect(parsed).toEqual({ unitTypeId: null, gramsPerUnit: 1 });
    });
  });

  describe('computeGramsFromQuantity', () => {
    it('uses normalized unit selection when computing grams', () => {
      const selection = buildUnitSelectionValue('package', '200.0');
      const grams = computeGramsFromQuantity('3', selection);
      expect(grams).toBe('600');
    });

    it('computes correctly for grams selection', () => {
      const grams = computeGramsFromQuantity('150', GRAMS_SELECTION);
      expect(grams).toBe('150');
    });

    it('returns empty string for invalid quantity', () => {
      const grams = computeGramsFromQuantity('abc', GRAMS_SELECTION);
      expect(grams).toBe('');
    });
  });

  describe('normalizeUnitOptions', () => {
    it('removes invalid entries', () => {
      const options = normalizeUnitOptions([
        { unitTypeId: 'package', gramsPerUnit: 200 },
        { unitTypeId: null, gramsPerUnit: 100 },
        { unitTypeId: 'piece', gramsPerUnit: 0 },
      ]);
      expect(options).toHaveLength(1);
      expect(options[0]).toEqual({ unitTypeId: 'package', gramsPerUnit: 200 });
    });

    it('removes duplicates', () => {
      const options = normalizeUnitOptions([
        { unitTypeId: 'package', gramsPerUnit: 200 },
        { unitTypeId: 'package', gramsPerUnit: 200 },
      ]);
      expect(options).toHaveLength(1);
    });

    it('preserves current selection if not in list', () => {
      const options = normalizeUnitOptions(
        [{ unitTypeId: 'package', gramsPerUnit: 200 }],
        'piece:50'
      );
      expect(options).toHaveLength(2);
      expect(options).toContainEqual({ unitTypeId: 'piece', gramsPerUnit: 50 });
    });
  });
});

