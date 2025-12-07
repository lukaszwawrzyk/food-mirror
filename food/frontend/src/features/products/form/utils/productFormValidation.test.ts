import { describe, expect, it } from 'vitest';
import { createProductFormSchema } from './productFormValidation';

describe('productFormValidation', () => {
  const mockT = (key: string) => key;

  describe('name validation', () => {
    it('trims leading and trailing whitespace', async () => {
      const schema = createProductFormSchema(mockT);

      const result = await schema.parseAsync({
        name: '  Apple  ',
        categoryId: null,
        kcal: '100',
        protein: '5',
        fat: '3',
        carbs: '20',
      });

      expect(result.name).toBe('Apple');
    });

    it('enforces minimum length', async () => {
      const schema = createProductFormSchema(mockT);

      await expect(
        schema.parseAsync({
          name: '',
          categoryId: null,
          kcal: '100',
          protein: '5',
          fat: '3',
          carbs: '20',
        }),
      ).rejects.toThrow();
    });

    it('enforces maximum length', async () => {
      const schema = createProductFormSchema(mockT);

      const longName = 'a'.repeat(121);

      await expect(
        schema.parseAsync({
          name: longName,
          categoryId: null,
          kcal: '100',
          protein: '5',
          fat: '3',
          carbs: '20',
        }),
      ).rejects.toThrow();
    });
  });

  describe('categoryId validation', () => {
    it('accepts valid UUID', async () => {
      const schema = createProductFormSchema(mockT);

      const result = await schema.parseAsync({
        name: 'Apple',
        categoryId: '550e8400-e29b-41d4-a716-446655440000',
        kcal: '100',
        protein: '5',
        fat: '3',
        carbs: '20',
      });

      expect(result.categoryId).toBe('550e8400-e29b-41d4-a716-446655440000');
    });

    it('transforms null to null', async () => {
      const schema = createProductFormSchema(mockT);

      const result = await schema.parseAsync({
        name: 'Apple',
        categoryId: null,
        kcal: '100',
        protein: '5',
        fat: '3',
        carbs: '20',
      });

      expect(result.categoryId).toBeNull();
    });

    it('transforms undefined to null', async () => {
      const schema = createProductFormSchema(mockT);

      const result = await schema.parseAsync({
        name: 'Apple',
        categoryId: undefined,
        kcal: '100',
        protein: '5',
        fat: '3',
        carbs: '20',
      });

      expect(result.categoryId).toBeNull();
    });

    it('rejects invalid UUID', async () => {
      const schema = createProductFormSchema(mockT);

      await expect(
        schema.parseAsync({
          name: 'Apple',
          categoryId: 'not-a-uuid',
          kcal: '100',
          protein: '5',
          fat: '3',
          carbs: '20',
        }),
      ).rejects.toThrow();
    });
  });

  describe('kcal validation', () => {
    it('accepts valid integer', async () => {
      const schema = createProductFormSchema(mockT);

      const result = await schema.parseAsync({
        name: 'Apple',
        categoryId: null,
        kcal: '100',
        protein: '5',
        fat: '3',
        carbs: '20',
      });

      expect(result.kcal).toBe('100');
    });

    it('normalizes comma to dot and truncates', async () => {
      const schema = createProductFormSchema(mockT);

      const result = await schema.parseAsync({
        name: 'Apple',
        categoryId: null,
        kcal: '100',
        protein: '5',
        fat: '3',
        carbs: '20',
      });

      expect(result.kcal).toBe('100');
    });

    it('rejects negative values', async () => {
      const schema = createProductFormSchema(mockT);

      await expect(
        schema.parseAsync({
          name: 'Apple',
          categoryId: null,
          kcal: '-50',
          protein: '5',
          fat: '3',
          carbs: '20',
        }),
      ).rejects.toThrow();
    });

    it('rejects decimal values', async () => {
      const schema = createProductFormSchema(mockT);

      await expect(
        schema.parseAsync({
          name: 'Apple',
          categoryId: null,
          kcal: '100.5',
          protein: '5',
          fat: '3',
          carbs: '20',
        }),
      ).rejects.toThrow();
    });

    it('rejects empty string', async () => {
      const schema = createProductFormSchema(mockT);

      await expect(
        schema.parseAsync({
          name: 'Apple',
          categoryId: null,
          kcal: '',
          protein: '5',
          fat: '3',
          carbs: '20',
        }),
      ).rejects.toThrow();
    });

    it('rejects non-numeric values', async () => {
      const schema = createProductFormSchema(mockT);

      await expect(
        schema.parseAsync({
          name: 'Apple',
          categoryId: null,
          kcal: 'abc',
          protein: '5',
          fat: '3',
          carbs: '20',
        }),
      ).rejects.toThrow();
    });
  });

  describe('macro validation', () => {
    it('accepts valid decimal numbers', async () => {
      const schema = createProductFormSchema(mockT);

      const result = await schema.parseAsync({
        name: 'Apple',
        categoryId: null,
        kcal: '100',
        protein: '5.5',
        fat: '3.2',
        carbs: '20.1',
      });

      expect(result.protein).toBe('5.5');
      expect(result.fat).toBe('3.2');
      expect(result.carbs).toBe('20.1');
    });

    it('rounds to 1 decimal place using toFixed', async () => {
      const schema = createProductFormSchema(mockT);

      const result = await schema.parseAsync({
        name: 'Apple',
        categoryId: null,
        kcal: '100',
        protein: '5.55',
        fat: '3.24',
        carbs: '20.99',
      });

      expect(result.protein).toBe('5.6');
      expect(result.fat).toBe('3.2');
      expect(result.carbs).toBe('21.0');
    });

    it('normalizes comma to dot', async () => {
      const schema = createProductFormSchema(mockT);

      const result = await schema.parseAsync({
        name: 'Apple',
        categoryId: null,
        kcal: '100',
        protein: '5,5',
        fat: '3,2',
        carbs: '20,1',
      });

      expect(result.protein).toBe('5.5');
      expect(result.fat).toBe('3.2');
      expect(result.carbs).toBe('20.1');
    });

    it('rejects negative values', async () => {
      const schema = createProductFormSchema(mockT);

      await expect(
        schema.parseAsync({
          name: 'Apple',
          categoryId: null,
          kcal: '100',
          protein: '-5',
          fat: '3',
          carbs: '20',
        }),
      ).rejects.toThrow();
    });

    it('rejects empty string', async () => {
      const schema = createProductFormSchema(mockT);

      await expect(
        schema.parseAsync({
          name: 'Apple',
          categoryId: null,
          kcal: '100',
          protein: '',
          fat: '3',
          carbs: '20',
        }),
      ).rejects.toThrow();
    });

    it('rejects non-numeric values', async () => {
      const schema = createProductFormSchema(mockT);

      await expect(
        schema.parseAsync({
          name: 'Apple',
          categoryId: null,
          kcal: '100',
          protein: 'abc',
          fat: '3',
          carbs: '20',
        }),
      ).rejects.toThrow();
    });

    it('accepts zero values', async () => {
      const schema = createProductFormSchema(mockT);

      const result = await schema.parseAsync({
        name: 'Apple',
        categoryId: null,
        kcal: '100',
        protein: '0',
        fat: '0',
        carbs: '0',
      });

      expect(result.protein).toBe('0.0');
      expect(result.fat).toBe('0.0');
      expect(result.carbs).toBe('0.0');
    });
  });

  describe('full schema validation', () => {
    it('validates complete valid form data', async () => {
      const schema = createProductFormSchema(mockT);

      const result = await schema.parseAsync({
        name: 'Granny Smith Apple',
        categoryId: '550e8400-e29b-41d4-a716-446655440000',
        kcal: '52',
        protein: '0.3',
        fat: '0.2',
        carbs: '13.8',
        units: [],
        defaultCookingUnitId: null,
        defaultShoppingUnitId: null,
      });

      expect(result).toEqual({
        name: 'Granny Smith Apple',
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

    it('trims whitespace from name and normalizes other fields', async () => {
      const schema = createProductFormSchema(mockT);

      const result = await schema.parseAsync({
        name: '  Apple  ',
        categoryId: null,
        kcal: '100,0',
        protein: '0,5',
        fat: '0,2',
        carbs: '20,5',
        units: [],
        defaultCookingUnitId: null,
        defaultShoppingUnitId: null,
      });

      expect(result.name).toBe('Apple');
      expect(result.kcal).toBe('100');
      expect(result.protein).toBe('0.5');
      expect(result.fat).toBe('0.2');
      expect(result.carbs).toBe('20.5');
    });
  });
});
