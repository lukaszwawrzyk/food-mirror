import { parseFormNumber } from "../../form/utils/productFormTransformers";
import type { ProductFormValues } from '../../form/utils/productForm.utils';

export type NutritionWarningKey = "kcalDeviation" | "macrosSum";

const MACRO_WARNING_TOLERANCE = 0.2;

export const computeNutritionWarnings = (
  values: Pick<ProductFormValues, "kcal" | "protein" | "fat" | "carbs">
): NutritionWarningKey[] => {
  const kcal = parseFormNumber(values.kcal);
  const protein = parseFormNumber(values.protein);
  const fat = parseFormNumber(values.fat);
  const carbs = parseFormNumber(values.carbs);

  if (kcal === null || protein === null || fat === null || carbs === null) {
    return [];
  }

  const warnings: NutritionWarningKey[] = [];
  const estimatedKcal = 4 * protein + 9 * fat + 4 * carbs;

  if (estimatedKcal > 0) {
    const deviation = Math.abs(kcal - estimatedKcal) / estimatedKcal;
    if (deviation > MACRO_WARNING_TOLERANCE) {
      warnings.push("kcalDeviation");
    }
  }

  if (protein + fat + carbs > 100) {
    warnings.push("macrosSum");
  }

  return warnings;
};
