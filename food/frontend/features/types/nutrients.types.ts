/**
 * Shared types for nutrition-related functionality across domains
 */

export interface NutrientValues {
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
}

export interface NutrientDisplayValues {
  kcal: string | number;
  protein: string | number;
  fat: string | number;
  carbs: string | number;
}
