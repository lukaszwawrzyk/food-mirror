import { z } from "zod";

import type {
  CreateRecipeTemplateRequest,
  ProductOutput,
  RecipeTemplateDetailView,
  UpdateRecipeTemplateRequest,
  ProductAmountInput,
  RecipeTemplateImageRequest,
} from "../../../../api/gen/types.gen";
import type { RecipeImageValue } from "../components/RecipeImageUploader";
import type { TranslationContextValue } from "../../../../core/i18n";
import {
  formatInputValue,
  parseDecimalInput as parseDecimal,
} from "../../../units";

export interface RecipeIngredientFormValues {
  productId: string;
  productName: string;
  quantity: string;
  unitTypeId: string | null;
  gramsPerUnit: string;
}

export interface RecipeFormValues {
  name: string;
  notes: string;
  portionCount: string;
  allowedSlotIds: string[];
  ingredients: RecipeIngredientFormValues[];
  image: RecipeImageValue | null;
  cookidooName: string;
  eatFreshOnly: boolean;
  overnightCook: boolean;
}

export interface RecipeNutritionSummary {
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
}

export const recipeFormDefaultValues: RecipeFormValues = {
  name: "",
  notes: "",
  portionCount: "1",
  allowedSlotIds: [],
  ingredients: [],
  image: null,
  cookidooName: "",
  eatFreshOnly: false,
  overnightCook: false,
};

export const createEmptyIngredient = (): RecipeIngredientFormValues => ({
  productId: "",
  productName: "",
  quantity: "",
  unitTypeId: null,
  gramsPerUnit: "1",
});

// Use shared parseDecimal from features/units for consistency
const normalizeDecimalInput = (value: string): number | null => {
  return parseDecimal(value);
};

const parsePortionCount = (portionCount: string): number => {
  const parsed = normalizeDecimalInput(portionCount);
  if (parsed === null || !Number.isFinite(parsed) || parsed <= 0) {
    return 1;
  }
  return parsed;
};

const sanitizeNotes = (notes: string): string => notes.trim();

const uuidSchema = z.string().uuid();

const ingredientHasContent = (
  ingredient: RecipeIngredientFormValues
): boolean => {
  return (
    ingredient.productId.trim().length > 0 ||
    ingredient.quantity.trim().length > 0
  );
};

const ingredientIsComplete = (
  ingredient: RecipeIngredientFormValues
): boolean => {
  return (
    ingredient.productId.trim().length > 0 &&
    ingredient.quantity.trim().length > 0
  );
};

export const createRecipeFormSchema = (t: TranslationContextValue["t"]) => {
  const nameSchema = z
    .string()
    .trim()
    .min(1, t("recipes.templates.form.validation.nameRequired"))
    .max(160, t("recipes.templates.form.validation.nameLength"));

  const notesSchema = z
    .string()
    .max(2000, t("recipes.templates.form.validation.notesLength"))
    .transform((value) => sanitizeNotes(value));

  const slotIdSchema = z
    .string()
    .trim()
    .min(1, t("recipes.templates.form.validation.slotInvalid"));

  const ingredientSchema = z
    .object({
      productId: z.string(),
      productName: z.string(),
      quantity: z.string(),
      unitTypeId: z.string().nullable(),
      gramsPerUnit: z.string(),
    })
    .superRefine((value, ctx) => {
      const hasProductId = value.productId.trim().length > 0;
      const hasQuantity = value.quantity.trim().length > 0;

      if (!hasProductId && !hasQuantity) {
        // Completely empty row – ignore it for validation purposes.
        return;
      }

      if (!hasProductId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: t("recipes.templates.form.validation.productRequired"),
          path: ["productId"],
        });
      } else if (!uuidSchema.safeParse(value.productId).success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: t("recipes.templates.form.validation.productRequired"),
          path: ["productId"],
        });
      }

      if (!hasQuantity) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: t("recipes.templates.form.validation.quantityRequired"),
          path: ["quantity"],
        });
        return;
      }

      const parsed = normalizeDecimalInput(value.quantity);
      if (parsed === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: t("recipes.templates.form.validation.quantityNumber"),
          path: ["quantity"],
        });
        return;
      }

      if (parsed > 100_000) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: t("recipes.templates.form.validation.quantityMax"),
          path: ["quantity"],
        });
      }
    });

  const imageSchema = z
    .object({
      dataBase64: z.string().min(1),
      mimeType: z.string().min(1),
    })
    .nullable()
    .optional();

  const cookidooNameSchema = z
    .string()
    .max(200, t("recipes.templates.form.validation.cookidooNameLength"))
    .transform((value) => value.trim());

  return z
    .object({
      name: nameSchema,
      notes: notesSchema,
      allowedSlotIds: z.array(slotIdSchema).default([]),
      ingredients: z.array(ingredientSchema),
      image: imageSchema.default(null),
      cookidooName: cookidooNameSchema.default(""),
      eatFreshOnly: z.boolean().default(false),
      overnightCook: z.boolean().default(false),
      portionCount: z
        .string()
        .trim()
        .min(1, t("recipes.templates.form.validation.portionCountRequired"))
        .superRefine((value, ctx) => {
          const parsed = normalizeDecimalInput(value);
          if (parsed === null) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: t(
                "recipes.templates.form.validation.portionCountNumber"
              ),
              path: ["portionCount"],
            });
            return;
          }

          if (parsed <= 0) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: t(
                "recipes.templates.form.validation.portionCountPositive"
              ),
              path: ["portionCount"],
            });
            return;
          }

          if (parsed > 1000) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: t("recipes.templates.form.validation.portionCountMax"),
              path: ["portionCount"],
            });
          }
        })
        .default("1"),
    })
    .transform((value) => ({
      ...value,
      notes: sanitizeNotes(value.notes),
    }));
};

export type RecipeFormSchema = ReturnType<typeof createRecipeFormSchema>;

export const ensureRecipeFormValues = (
  values: Partial<RecipeFormValues> | undefined
): RecipeFormValues => {
  const merged: RecipeFormValues = {
    ...recipeFormDefaultValues,
    ...values,
    ingredients: values?.ingredients ?? [],
  };

  return {
    name: merged.name ?? "",
    notes: merged.notes ?? "",
    portionCount: merged.portionCount ?? "1",
    allowedSlotIds: merged.allowedSlotIds ?? [],
    ingredients: merged.ingredients,
    image: merged.image ?? null,
    cookidooName: merged.cookidooName ?? "",
    eatFreshOnly: merged.eatFreshOnly ?? false,
    overnightCook: merged.overnightCook ?? false,
  };
};

export const toAmountInput = (
  values: RecipeIngredientFormValues,
  portionCount: string | number = 1
): ProductAmountInput => {
  const portion =
    typeof portionCount === "number"
      ? portionCount
      : parsePortionCount(portionCount);
  const quantity = normalizeDecimalInput(values.quantity);
  const gramsPerUnit = normalizeDecimalInput(values.gramsPerUnit) ?? 1;

  return {
    quantity: (quantity ?? 0) / portion,
    unit: {
      unitTypeId: values.unitTypeId,
      gramsPerUnit: gramsPerUnit,
    },
  };
};

const parseNutrient = (value: number | string): number => {
  if (typeof value === "number") {
    return value;
  }
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

/**
 * Computes nutrients for a single ingredient based on amount * gramsPerUnit.
 * Returns null if product is not available or quantity is invalid.
 */
export const computeIngredientNutrients = (
  ingredient: RecipeIngredientFormValues,
  product: ProductOutput | null,
  portionCount: number = 1
): RecipeNutritionSummary | null => {
  if (!product || !ingredient.quantity) {
    return null;
  }

  const qty = normalizeDecimalInput(ingredient.quantity);
  const gpu = normalizeDecimalInput(ingredient.gramsPerUnit);

  if (qty === null || qty <= 0 || gpu === null || gpu <= 0) {
    return null;
  }

  const portion = portionCount > 0 ? portionCount : 1;
  const totalGrams = (qty / portion) * gpu;
  const factor = totalGrams / 100;
  const roundMacro = (value: number) => Math.round(value * 10) / 10;

  return {
    kcal: Math.round(product.nutrients.kcal * factor),
    protein: roundMacro(parseNutrient(product.nutrients.protein) * factor),
    fat: roundMacro(parseNutrient(product.nutrients.fat) * factor),
    carbs: roundMacro(parseNutrient(product.nutrients.carbs) * factor),
  };
};

export const computeRecipeNutrients = (
  values: RecipeIngredientFormValues[],
  products: Map<string, ProductOutput>,
  portionCount: number = 1
): RecipeNutritionSummary => {
  let totalKcal = 0;
  let totalProtein = 0;
  let totalFat = 0;
  let totalCarbs = 0;

  values.forEach((ingredient) => {
    if (!ingredientIsComplete(ingredient)) {
      return;
    }

    const product = products.get(ingredient.productId);
    if (!product) {
      return;
    }

    const summary = computeIngredientNutrients(
      ingredient,
      product,
      portionCount
    );
    if (!summary) return;

    totalKcal += summary.kcal;
    totalProtein += summary.protein;
    totalFat += summary.fat;
    totalCarbs += summary.carbs;
  });

  const roundMacro = (value: number) => Math.round(value * 10) / 10;

  return {
    kcal: Math.round(totalKcal),
    protein: roundMacro(totalProtein),
    fat: roundMacro(totalFat),
    carbs: roundMacro(totalCarbs),
  };
};

export const mapRecipeTemplateToFormValues = (
  template: RecipeTemplateDetailView
): RecipeFormValues => {
  const ingredients =
    template.ingredients.length > 0
      ? template.ingredients.map((ingredient) => ({
          productId: ingredient.product.id,
          productName: ingredient.product.name,
          quantity: formatInputValue(ingredient.amount.quantity ?? ""),
          unitTypeId: ingredient.amount.unit.unitTypeId ?? null,
          gramsPerUnit: formatInputValue(
            ingredient.amount.unit.gramsPerUnit ?? "1"
          ),
        }))
      : [];

  const image: RecipeImageValue | null = template.thumbnail
    ? {
        dataBase64: template.thumbnail.base64,
        mimeType: template.thumbnail.mimeType,
      }
    : null;

  return ensureRecipeFormValues({
    name: template.name,
    notes: template.notes ?? "",
    portionCount: "1",
    allowedSlotIds: [...template.allowedSlotIds],
    ingredients,
    image,
    cookidooName: template.cookidooName ?? "",
    eatFreshOnly: template.eatFreshOnly,
    overnightCook: template.overnightCook,
  });
};

const mapIngredientsToRequest = (
  values: RecipeIngredientFormValues[],
  portionCount: string | number = 1
) =>
  values
    .filter((ingredient) => ingredientIsComplete(ingredient))
    .map((ingredient) => ({
      productId: ingredient.productId,
      amount: toAmountInput(ingredient, portionCount),
    }));

export const mapRecipeFormValuesToCreateTemplateRequest = (
  values: RecipeFormValues
): CreateRecipeTemplateRequest => ({
  name: values.name.trim(),
  notes: values.notes.trim().length > 0 ? values.notes.trim() : null,
  allowedSlotIds: values.allowedSlotIds,
  ingredients: mapIngredientsToRequest(values.ingredients, values.portionCount),
  image:
    values.image &&
    values.image.dataBase64 &&
    values.image.dataBase64.trim().length > 0
      ? ({
          dataBase64: values.image.dataBase64,
          mimeType: values.image.mimeType,
        } as RecipeTemplateImageRequest)
      : null,
  cookidooName:
    values.cookidooName.trim().length > 0 ? values.cookidooName.trim() : null,
  eatFreshOnly: values.eatFreshOnly,
  overnightCook: values.overnightCook,
});

export const mapRecipeFormValuesToUpdateTemplateRequest = (
  values: RecipeFormValues
): UpdateRecipeTemplateRequest => ({
  name: values.name.trim(),
  notes: values.notes.trim().length > 0 ? values.notes.trim() : null,
  allowedSlotIds: values.allowedSlotIds,
  ingredients: mapIngredientsToRequest(values.ingredients, values.portionCount),
  image:
    values.image &&
    values.image.dataBase64 &&
    values.image.dataBase64.trim().length > 0
      ? ({
          dataBase64: values.image.dataBase64,
          mimeType: values.image.mimeType,
        } as RecipeTemplateImageRequest)
      : null,
  cookidooName:
    values.cookidooName.trim().length > 0 ? values.cookidooName.trim() : null,
  eatFreshOnly: values.eatFreshOnly,
  overnightCook: values.overnightCook,
});

export const filterCompletedIngredients = (
  ingredients: RecipeIngredientFormValues[]
): RecipeIngredientFormValues[] => ingredients.filter(ingredientIsComplete);

export const hasCompletedIngredients = (
  ingredients: RecipeIngredientFormValues[]
): boolean => ingredients.some(ingredientIsComplete);

export const removeBlankIngredients = (
  ingredients: RecipeIngredientFormValues[]
): RecipeIngredientFormValues[] => ingredients.filter(ingredientHasContent);

export const isRecipeFormValuesPristine = (
  values: RecipeFormValues
): boolean => {
  if (values.name.trim().length > 0) {
    return false;
  }
  if (values.notes.trim().length > 0) {
    return false;
  }
  if (values.allowedSlotIds.length > 0) {
    return false;
  }
  return !hasCompletedIngredients(values.ingredients);
};
