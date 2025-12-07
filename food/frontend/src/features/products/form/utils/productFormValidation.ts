import { z } from "zod";
import type { TranslationContextValue } from "../../../../core/i18n";

export const createProductFormSchema = (t: TranslationContextValue["t"]) => {
  const nameSchema = z
    .string()
    .min(1, t("products.form.validation.nameRequired"))
    .max(120, t("products.form.validation.nameLength"))
    .transform((value) => value.trim());

  const categorySchema = z
    .union([
      z
        .string()
        .uuid({ message: t("products.form.validation.categoryInvalid") }),
      z.null(),
      z.undefined(),
    ])
    .transform((value) => value ?? null);

  const kcalSchema = z
    .string()
    .trim()
    .superRefine((value, ctx) => {
      if (value.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: t("products.form.validation.kcalRequired"),
        });
        return;
      }

      const normalized = value.replace(",", ".");
      const parsed = Number.parseFloat(normalized);

      if (!Number.isFinite(parsed)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: t("products.form.validation.kcalNumber"),
        });
        return;
      }

      if (!Number.isInteger(parsed)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: t("products.form.validation.kcalInteger"),
        });
        return;
      }

      if (parsed < 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: t("products.form.validation.kcalMin"),
        });
      }
    })
    .transform((value) => {
      const normalized = value.replace(",", ".");
      const parsed = Number.parseFloat(normalized);
      return Number.isFinite(parsed)
        ? String(Math.max(0, Math.trunc(parsed)))
        : "";
    });

  const macroSchema = z
    .string()
    .trim()
    .superRefine((value, ctx) => {
      if (value.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: t("products.form.validation.macroRequired"),
        });
        return;
      }

      const normalized = value.replace(",", ".");
      const parsed = Number.parseFloat(normalized);

      if (!Number.isFinite(parsed)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: t("products.form.validation.macroNumber"),
        });
        return;
      }

      if (parsed < 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: t("products.form.validation.macroMin"),
        });
      }
    })
    .transform((value) => {
      const normalized = value.replace(",", ".");
      const parsed = Number.parseFloat(normalized);
      if (!Number.isFinite(parsed)) {
        return "";
      }
      const rounded = Math.round(Math.max(0, parsed) * 10) / 10;
      return rounded.toFixed(1);
    });

  const unitSchema = z.object({
    unitTypeId: z.string().min(1, t("products.form.validation.unitTypeRequired")),
    gramsPerUnit: z.string().trim().superRefine((val, ctx) => {
      const normalized = val.replace(",", ".");
      const parsed = Number.parseFloat(normalized);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: t("products.form.validation.gramsPositive"),
        });
      }
    }),
  });

  const storageLocationSchema = z
    .union([
      z.string().uuid(),
      z.literal("__none__"),
      z.literal(""),
      z.null(),
      z.undefined(),
    ])
    .transform((value) => {
      if (value === "__none__" || value === "" || value == null) {
        return null;
      }
      return value;
    });

  return z.object({
    name: nameSchema,
    categoryId: categorySchema,
    storageLocationIdOverride: storageLocationSchema,
    kcal: kcalSchema,
    protein: macroSchema,
    fat: macroSchema,
    carbs: macroSchema,
    units: z.array(unitSchema).default([]),
    defaultCookingUnitId: z.string().nullable().default(null),
    defaultShoppingUnitId: z.string().nullable().default(null),
  });
};

export type ProductFormSchema = ReturnType<typeof createProductFormSchema>;
