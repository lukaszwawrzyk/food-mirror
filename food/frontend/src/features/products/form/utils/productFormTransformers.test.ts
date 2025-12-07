import { describe, expect, it } from 'vitest';
import {
  parseFormNumber,
  mapFormToCreateRequest,
  mapFormToUpdateRequest,
  mapProductToFormValues,
} from './productFormTransformers';
import type { ProductFormValues } from "./productFormTransformers";

describe('productFormTransformers', () => {
  describe('parseFormNumber', () => {
    it('parses valid number string', () => {
      expect(parseFormNumber('100')).toBe(100);
      expect(parseFormNumber('5.5')).toBe(5.5);
      expect(parseFormNumber('0')).toBe(0);
    });

    it('handles comma as decimal separator', () => {
      expect(parseFormNumber('5,5')).toBe(5.5);
      expect(parseFormNumber('100,25')).toBe(100.25);
    });

    it('returns null for empty string', () => {
      expect(parseFormNumber('')).toBeNull();
      expect(parseFormNumber('   ')).toBeNull();
    });

    it('returns null for non-numeric values', () => {
      expect(parseFormNumber('abc')).toBeNull();
      expect(parseFormNumber('xyz123')).toBeNull();
    });

    it('returns null for non-string input', () => {
      expect(parseFormNumber(null as any)).toBeNull();
      expect(parseFormNumber(undefined as any)).toBeNull();
    });
  });

  describe('mapFormToCreateRequest', () => {
    it('converts form values to CreateProductRequest', () => {
      const formValues: ProductFormValues = {
        name: 'Apple',
        categoryId: '550e8400-e29b-41d4-a716-446655440000',
        storageLocationIdOverride: null,
        kcal: '52',
        protein: '0.3',
        fat: '0.2',
        carbs: '13.8',
        units: [],
        defaultCookingUnitId: null,
        defaultShoppingUnitId: null,
      };

      const result = mapFormToCreateRequest(formValues);

      expect(result).toEqual({
        name: 'Apple',
        categoryId: '550e8400-e29b-41d4-a716-446655440000',
        storageLocationIdOverride: null,
        nutrients: {
          kcal: 52,
          protein: 0.3,
          fat: 0.2,
          carbs: 13.8,
        },
        units: { allUnits: [], defaults: [] },
      });
    });

    it('normalizes whitespace in product name', () => {
      const formValues: ProductFormValues = {
        name: '  Apple   Juice  ',
        categoryId: null,
        storageLocationIdOverride: null,
        kcal: '100',
        protein: '0.5',
        fat: '0.2',
        carbs: '24',
        units: [],
        defaultCookingUnitId: null,
        defaultShoppingUnitId: null,
      };

      const result = mapFormToCreateRequest(formValues);

      expect(result.name).toBe('Apple Juice');
    });

    it('collapses internal whitespace in name', () => {
      const formValues: ProductFormValues = {
        name: 'Fresh    Organic    Apple',
        categoryId: null,
        storageLocationIdOverride: null,
        kcal: '100',
        protein: '0.5',
        fat: '0.2',
        carbs: '24',
        units: [],
        defaultCookingUnitId: null,
        defaultShoppingUnitId: null,
      };

      const result = mapFormToCreateRequest(formValues);

      expect(result.name).toBe('Fresh Organic Apple');
    });

    it('handles null categoryId', () => {
      const formValues: ProductFormValues = {
        name: 'Apple',
        categoryId: null,
        storageLocationIdOverride: null,
        kcal: '52',
        protein: '0.3',
        fat: '0.2',
        carbs: '13.8',
        units: [],
        defaultCookingUnitId: null,
        defaultShoppingUnitId: null,
      };

      const result = mapFormToCreateRequest(formValues);

      expect(result.categoryId).toBeNull();
    });

    it('converts numeric strings correctly', () => {
      const formValues: ProductFormValues = {
        name: 'Product',
        categoryId: null,
        storageLocationIdOverride: null,
        kcal: '200',
        protein: '10.5',
        fat: '5.25',
        carbs: '30.75',
        units: [],
        defaultCookingUnitId: null,
        defaultShoppingUnitId: null,
      };

      const result = mapFormToCreateRequest(formValues);

      expect(result.nutrients).toEqual({
        kcal: 200,
        protein: 10.5,
        fat: 5.25,
        carbs: 30.75,
      });
    });
  });

  describe('mapFormToUpdateRequest', () => {
    it('converts form values to UpdateProductRequest', () => {
      const formValues: ProductFormValues = {
        name: 'Updated Apple',
        categoryId: '550e8400-e29b-41d4-a716-446655440000',
        storageLocationIdOverride: null,
        kcal: '60',
        protein: '0.4',
        fat: '0.3',
        carbs: '15.0',
        units: [],
        defaultCookingUnitId: null,
        defaultShoppingUnitId: null,
      };

      const result = mapFormToUpdateRequest(formValues);

      expect(result).toEqual({
        name: 'Updated Apple',
        categoryId: '550e8400-e29b-41d4-a716-446655440000',
        storageLocationIdOverride: null,
        nutrients: {
          kcal: 60,
          protein: 0.4,
          fat: 0.3,
          carbs: 15.0,
        },
        units: { allUnits: [], defaults: [] },
      });
    });

    it('normalizes whitespace like mapFormToCreateRequest', () => {
      const formValues: ProductFormValues = {
        name: '  Updated   Apple  ',
        categoryId: null,
        storageLocationIdOverride: null,
        kcal: '52',
        protein: '0.3',
        fat: '0.2',
        carbs: '13.8',
        units: [],
        defaultCookingUnitId: null,
        defaultShoppingUnitId: null,
      };

      const result = mapFormToUpdateRequest(formValues);

      expect(result.name).toBe('Updated Apple');
    });
  });

  describe('mapProductToFormValues', () => {
    it('converts ProductOutput to form values', () => {
      const product = {
        name: 'Apple',
        categoryId: '550e8400-e29b-41d4-a716-446655440000',
        nutrients: {
          kcal: 52,
          protein: 0.3,
          fat: 0.2,
          carbs: 13.8,
        },
        units: { allUnits: [], defaults: [] },
      };

      const result = mapProductToFormValues(product as any);

      expect(result).toEqual({
        name: 'Apple',
        categoryId: '550e8400-e29b-41d4-a716-446655440000',
        storageLocationIdOverride: null,
        kcal: '52',
        protein: '0.3',
        fat: '0.2',
        carbs: '13.8',
        units: [],
        defaultCookingUnitId: null,
        defaultShoppingUnitId: null,
      });
    });

    it('formats decimal values to 1 decimal place', () => {
      const product = {
        name: 'Product',
        categoryId: null,
        nutrients: {
          kcal: 100,
          protein: 5.555,
          fat: 3.24,
          carbs: 20.99,
        },
        units: { allUnits: [], defaults: [] },
      };

      const result = mapProductToFormValues(product as any);

      expect(result.protein).toBe('5.6');
      expect(result.fat).toBe('3.2');
      expect(result.carbs).toBe('21.0');
    });

    it('handles null nutrients', () => {
      const product = {
        name: 'Product',
        categoryId: null,
        nutrients: {
          kcal: null,
          protein: null,
          fat: null,
          carbs: null,
        },
        units: { allUnits: [], defaults: [] },
      };

      const result = mapProductToFormValues(product as any);

      expect(result.kcal).toBe('');
      expect(result.protein).toBe('');
      expect(result.fat).toBe('');
      expect(result.carbs).toBe('');
    });

    it('handles undefined nutrients', () => {
      const product = {
        name: 'Product',
        categoryId: null,
        nutrients: {
          kcal: undefined,
          protein: undefined,
          fat: undefined,
          carbs: undefined,
        },
        units: { allUnits: [], defaults: [] },
      };

      const result = mapProductToFormValues(product as any);

      expect(result.kcal).toBe('');
      expect(result.protein).toBe('');
      expect(result.fat).toBe('');
      expect(result.carbs).toBe('');
    });

    it('converts null categoryId to null', () => {
      const product = {
        name: 'Product',
        categoryId: null,
        nutrients: {
          kcal: 100,
          protein: 5.0,
          fat: 3.0,
          carbs: 20.0,
        },
        units: { allUnits: [], defaults: [] },
      };

      const result = mapProductToFormValues(product as any);

      expect(result.categoryId).toBeNull();
    });

    it('preserves categoryId when present', () => {
      const product = {
        name: 'Product',
        categoryId: '550e8400-e29b-41d4-a716-446655440000',
        nutrients: {
          kcal: 100,
          protein: 5.0,
          fat: 3.0,
          carbs: 20.0,
        },
        units: { allUnits: [], defaults: [] },
      };

      const result = mapProductToFormValues(product as any);

      expect(result.categoryId).toBe('550e8400-e29b-41d4-a716-446655440000');
    });

    it('handles zero values correctly', () => {
      const product = {
        name: 'Product',
        categoryId: null,
        nutrients: {
          kcal: 0,
          protein: 0,
          fat: 0,
          carbs: 0,
        },
        units: { allUnits: [], defaults: [] },
      };

      const result = mapProductToFormValues(product as any);

      expect(result.kcal).toBe('0');
      expect(result.protein).toBe('0.0');
      expect(result.fat).toBe('0.0');
      expect(result.carbs).toBe('0.0');
    });
  });
});
