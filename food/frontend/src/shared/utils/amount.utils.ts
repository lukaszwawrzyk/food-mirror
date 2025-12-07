import type { ProductAmountInput, ProductAmountOutput } from '../../api/gen/types.gen';

const gramsFormatter = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

export const formatGrams = (grams: number): string => {
  return `${gramsFormatter.format(grams)} g`;
};

export const getGramsValue = (amount?: ProductAmountOutput | ProductAmountInput | null): number | null => {
  if (!amount) return null;
  const qty = Number(amount.quantity);
  const gpu = Number(amount.unit.gramsPerUnit);
  if (!Number.isFinite(qty) || !Number.isFinite(gpu)) return null;
  return qty * gpu;
};

export const formatAmountAsGrams = (amount?: ProductAmountOutput | null): string => {
  const grams = getGramsValue(amount);
  if (grams === null) return '';
  return formatGrams(grams);
};

/**
 * Creates a ProductAmountInput representing grams.
 * Used for legacy compatibility where we only had grams.
 */
export const createGramAmountInput = (grams: number): ProductAmountInput => ({
  quantity: grams,
  unit: { unitTypeId: null, gramsPerUnit: 1 },
});
