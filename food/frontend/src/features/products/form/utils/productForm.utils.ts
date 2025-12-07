/**
 * @deprecated This module has been split into focused modules.
 * Import from the specific modules instead:
 * - productFormValidation.ts - createProductFormSchema, ProductFormSchema
 * - productFormTransformers.ts - mapFormToCreateRequest, mapFormToUpdateRequest, mapProductToFormValues, productFormDefaultValues
 * - nutritionCalculations.ts - computeNutritionWarnings, NutritionWarningKey
 * - productErrorHandling.ts - extractProductDuplicateConflict, ProductDuplicateConflict
 * - productQueryMatchers.ts - categoryQueryMatcher
 */

// Re-export for backward compatibility
export type { ProductFormSchema } from "./productFormValidation";
export { createProductFormSchema } from "./productFormValidation";

export type { NutritionWarningKey } from "../../shared/utils/nutritionCalculations";
export { computeNutritionWarnings } from "../../shared/utils/nutritionCalculations";

export {
  mapFormToCreateRequest,
  mapFormToUpdateRequest,
  mapProductToFormValues,
  productFormDefaultValues,
} from "./productFormTransformers";

export type { ProductFormValues } from "./productFormTransformers";


export type { ProductDuplicateConflict } from "../../shared/utils/productErrorHandling";
export { extractProductDuplicateConflict } from "../../shared/utils/productErrorHandling";

export { categoryQueryMatcher } from "../../shared/utils/productQueryMatchers";
