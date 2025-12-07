import { describe, expect, it, vi } from 'vitest';
import { computeNutritionWarnings } from './nutritionCalculations';

// Mock the parseFormNumber dependency
vi.mock('../../form/utils/productFormTransformers', () => ({
  parseFormNumber: vi.fn((value: string | null | undefined) => {
    if (value === null || value === undefined || value === '') {
      return null;
    }
    const normalized = String(value).replace(',', '.');
    const num = parseFloat(normalized);
    return isNaN(num) ? null : num;
  }),
}));

describe('computeNutritionWarnings', () => {
  describe('missing values', () => {
    it('returns empty array when any value is null', () => {
      expect(computeNutritionWarnings({
        kcal: '',
        protein: '10',
        fat: '5',
        carbs: '20',
      })).toEqual([]);

      expect(computeNutritionWarnings({
        kcal: '100',
        protein: '',
        fat: '5',
        carbs: '20',
      })).toEqual([]);

      expect(computeNutritionWarnings({
        kcal: '100',
        protein: '10',
        fat: '',
        carbs: '20',
      })).toEqual([]);

      expect(computeNutritionWarnings({
        kcal: '100',
        protein: '10',
        fat: '5',
        carbs: '',
      })).toEqual([]);
    });
  });

  describe('kcal deviation warning', () => {
    it('warns when deviation exceeds 20% (0.2)', () => {
      // Estimated: 4*10 + 9*5 + 4*20 = 40 + 45 + 80 = 165
      // Actual: 300, deviation: 135/165 = 0.818 > 0.2 ✓
      expect(computeNutritionWarnings({
        kcal: '300',
        protein: '10',
        fat: '5',
        carbs: '20',
      })).toContain('kcalDeviation');
    });

    it('warns when deviation is slightly above 20%', () => {
      // Estimated: 4*10 + 9*5 + 4*20 = 165
      // Actual: 200, deviation: 35/165 = 0.212 > 0.2 ✓
      expect(computeNutritionWarnings({
        kcal: '200',
        protein: '10',
        fat: '5',
        carbs: '20',
      })).toContain('kcalDeviation');
    });

    it('does not warn when deviation is at exactly 20%', () => {
      // Estimated: 4*10 + 9*5 + 4*20 = 165
      // Actual: 165 * 1.2 = 198, deviation: 33/165 = 0.2 (boundary)
      expect(computeNutritionWarnings({
        kcal: '198',
        protein: '10',
        fat: '5',
        carbs: '20',
      })).not.toContain('kcalDeviation');
    });

    it('does not warn when deviation is below 20%', () => {
      // Estimated: 4*10 + 9*5 + 4*20 = 165
      // Actual: 180, deviation: 15/165 = 0.091 < 0.2 ✓
      expect(computeNutritionWarnings({
        kcal: '180',
        protein: '10',
        fat: '5',
        carbs: '20',
      })).not.toContain('kcalDeviation');
    });

    it('does not warn when estimated kcal is zero', () => {
      // Estimated: 4*0 + 9*0 + 4*0 = 0
      expect(computeNutritionWarnings({
        kcal: '500',
        protein: '0',
        fat: '0',
        carbs: '0',
      })).not.toContain('kcalDeviation');
    });

    it('handles negative kcal deviation', () => {
      // Estimated: 4*10 + 9*5 + 4*20 = 165
      // Actual: 50, deviation: 115/165 = 0.697 > 0.2 ✓
      expect(computeNutritionWarnings({
        kcal: '50',
        protein: '10',
        fat: '5',
        carbs: '20',
      })).toContain('kcalDeviation');
    });
  });

  describe('macros sum warning', () => {
    it('warns when macro sum exceeds 100g', () => {
      // 60 + 30 + 20 = 110 > 100
      expect(computeNutritionWarnings({
        kcal: '500',
        protein: '60',
        fat: '30',
        carbs: '20',
      })).toContain('macrosSum');
    });

    it('warns when macro sum is significantly above 100g', () => {
      // 50 + 50 + 50 = 150 > 100
      expect(computeNutritionWarnings({
        kcal: '500',
        protein: '50',
        fat: '50',
        carbs: '50',
      })).toContain('macrosSum');
    });

    it('does not warn when macro sum is exactly 100g', () => {
      // 40 + 30 + 30 = 100 (boundary)
      expect(computeNutritionWarnings({
        kcal: '500',
        protein: '40',
        fat: '30',
        carbs: '30',
      })).not.toContain('macrosSum');
    });

    it('does not warn when macro sum is below 100g', () => {
      // 30 + 25 + 20 = 75 < 100
      expect(computeNutritionWarnings({
        kcal: '500',
        protein: '30',
        fat: '25',
        carbs: '20',
      })).not.toContain('macrosSum');
    });

    it('does not warn when macro sum is just below 100g', () => {
      // 40 + 30 + 29.9 = 99.9 < 100
      expect(computeNutritionWarnings({
        kcal: '500',
        protein: '40',
        fat: '30',
        carbs: '29.9',
      })).not.toContain('macrosSum');
    });
  });

  describe('combined warnings', () => {
    it('returns both warnings when both conditions are met', () => {
      // Macros: 60 + 30 + 20 = 110 > 100
      // Estimated: 4*60 + 9*30 + 4*20 = 240 + 270 + 80 = 590
      // Actual: 300, deviation: 290/590 = 0.492 > 0.2
      const warnings = computeNutritionWarnings({
        kcal: '300',
        protein: '60',
        fat: '30',
        carbs: '20',
      });
      expect(warnings).toContain('kcalDeviation');
      expect(warnings).toContain('macrosSum');
    });

    it('returns only macrosSum when only that condition is met', () => {
      // Macros: 60 + 30 + 20 = 110 > 100
      // Estimated: 4*60 + 9*30 + 4*20 = 590
      // Actual: 590 (no deviation)
      expect(computeNutritionWarnings({
        kcal: '590',
        protein: '60',
        fat: '30',
        carbs: '20',
      })).toEqual(['macrosSum']);
    });

    it('returns only kcalDeviation when only that condition is met', () => {
      // Macros: 30 + 25 + 20 = 75 < 100 (no warning)
      // Estimated: 4*30 + 9*25 + 4*20 = 120 + 225 + 80 = 425
      // Actual: 600, deviation: 175/425 = 0.412 > 0.2
      expect(computeNutritionWarnings({
        kcal: '600',
        protein: '30',
        fat: '25',
        carbs: '20',
      })).toEqual(['kcalDeviation']);
    });

    it('returns empty array when neither condition is met', () => {
      // Macros: 30 + 25 + 20 = 75 < 100
      // Estimated: 4*30 + 9*25 + 4*20 = 425
      // Actual: 425 (no deviation)
      expect(computeNutritionWarnings({
        kcal: '425',
        protein: '30',
        fat: '25',
        carbs: '20',
      })).toEqual([]);
    });
  });

  describe('edge cases', () => {
    it('handles comma-separated decimal values', () => {
      // This should be handled by parseFormNumber mock
      expect(computeNutritionWarnings({
        kcal: '500',
        protein: '30,5',
        fat: '25,0',
        carbs: '20,0',
      })).toBeDefined();
    });

    it('handles very small values', () => {
      // 0.1 + 0.1 + 0.1 = 0.3 < 100
      // Estimated: 4*0.1 + 9*0.1 + 4*0.1 = 1.7
      expect(computeNutritionWarnings({
        kcal: '2',
        protein: '0.1',
        fat: '0.1',
        carbs: '0.1',
      })).not.toContain('macrosSum');
    });

    it('handles zero macros', () => {
      // 0 + 0 + 0 = 0 < 100
      // Estimated: 0
      expect(computeNutritionWarnings({
        kcal: '0',
        protein: '0',
        fat: '0',
        carbs: '0',
      })).toEqual([]);
    });
  });
});
