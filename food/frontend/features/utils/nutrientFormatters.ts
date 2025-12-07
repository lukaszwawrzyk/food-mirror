/**
 * Centralized nutrient formatting utilities
 */

export const caloriesFormatter = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 0,
});

export const macroFormatter = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 1,
});

export const formatCalories = (kcal: number): string => {
  return caloriesFormatter.format(kcal);
};

export const formatMacro = (value: number): string => {
  return macroFormatter.format(value);
};
