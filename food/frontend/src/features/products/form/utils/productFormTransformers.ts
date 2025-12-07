import type {
  CreateProductRequest,
  ProductOutput,
  UpdateProductRequest,
  ProductUnitInput,
  DefaultUnitAssignmentInput,
} from "../../../../api/gen/types.gen";

export interface ProductUnitFormValue {
  unitTypeId: string;
  gramsPerUnit: string;
}

export interface ProductFormValues {
  name: string;
  categoryId: string | null;
  storageLocationIdOverride: string | null;
  kcal: string;
  protein: string;
  fat: string;
  carbs: string;
  units: ProductUnitFormValue[];
  defaultCookingUnitId: string | null;
  defaultShoppingUnitId: string | null;
}

const normalizeProductName = (value: string): string => {
  return value.trim().replace(/\s+/g, " ");
};

const formatMacroValue = (
  value: string | number | null | undefined
): string => {
  if (value == null) {
    return "";
  }

  const numeric = typeof value === "number" ? value : Number.parseFloat(value);
  if (!Number.isFinite(numeric)) {
    return "";
  }

  const rounded = Math.round(numeric * 10) / 10;
  return rounded.toFixed(1);
};

export const parseFormNumber = (value: string): number | null => {
  if (typeof value !== "string" || value.trim().length === 0) {
    return null;
  }

  const normalized = value.replace(",", ".");
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : null;
};

const mapUnitsToRequest = (values: ProductFormValues) => {
  const allUnits: ProductUnitInput[] = values.units
    .filter((u) => u.unitTypeId && u.gramsPerUnit)
    .map((u) => ({
      unitTypeId: u.unitTypeId,
      gramsPerUnit: Number.parseFloat(u.gramsPerUnit),
    }));

  const defaults: DefaultUnitAssignmentInput[] = [];
  
  const findUnit = (compositeKey: string): ProductUnitInput | undefined => {
    const [typeId, grams] = compositeKey.split(':');
    return allUnits.find((u) => u.unitTypeId === typeId && u.gramsPerUnit === Number.parseFloat(grams));
  };

  if (values.defaultCookingUnitId) {
    const unit = findUnit(values.defaultCookingUnitId);
    if (unit) {
      defaults.push({ scope: 'COOKING', unit });
    }
  }
  if (values.defaultShoppingUnitId) {
    const unit = findUnit(values.defaultShoppingUnitId);
    if (unit) {
      defaults.push({ scope: 'SHOPPING', unit });
    }
  }

  return { allUnits, defaults };
};

export const mapFormToCreateRequest = (
  values: ProductFormValues
): CreateProductRequest => ({
  name: normalizeProductName(values.name),
  categoryId: values.categoryId ?? null,
  storageLocationIdOverride: values.storageLocationIdOverride ?? null,
  nutrients: {
    kcal: Number.parseInt(values.kcal, 10),
    protein: Number.parseFloat(values.protein),
    fat: Number.parseFloat(values.fat),
    carbs: Number.parseFloat(values.carbs),
  },
  units: mapUnitsToRequest(values),
});

export const mapFormToUpdateRequest = (
  values: ProductFormValues
): UpdateProductRequest => ({
  name: normalizeProductName(values.name),
  categoryId: values.categoryId ?? null,
  storageLocationIdOverride: values.storageLocationIdOverride ?? null,
  nutrients: {
    kcal: Number.parseInt(values.kcal, 10),
    protein: Number.parseFloat(values.protein),
    fat: Number.parseFloat(values.fat),
    carbs: Number.parseFloat(values.carbs),
  },
  units: mapUnitsToRequest(values),
});

const createCompositeKey = (unitTypeId: string | null | undefined, gramsPerUnit: string | number): string | null => {
  if (!unitTypeId) return null;
  return `${unitTypeId}:${gramsPerUnit}`;
};

export const mapProductToFormValues = (
  product: ProductOutput
): ProductFormValues => {
  const cookingDefaultUnit = product.units?.defaults?.find(d => d.scope === 'COOKING')?.unit;
  const shoppingDefaultUnit = product.units?.defaults?.find(d => d.scope === 'SHOPPING')?.unit;

  const cookingDefault = cookingDefaultUnit ? createCompositeKey(cookingDefaultUnit.unitTypeId, cookingDefaultUnit.gramsPerUnit) : null;
  const shoppingDefault = shoppingDefaultUnit ? createCompositeKey(shoppingDefaultUnit.unitTypeId, shoppingDefaultUnit.gramsPerUnit) : null;

  return {
    name: product.name,
    categoryId: product.categoryId ?? null,
    storageLocationIdOverride: product.storageLocationIdOverride ?? null,
    kcal: String(product.nutrients.kcal ?? ""),
    protein: formatMacroValue(product.nutrients.protein),
    fat: formatMacroValue(product.nutrients.fat),
    carbs: formatMacroValue(product.nutrients.carbs),
    units: product.units?.allUnits?.map(u => ({
      unitTypeId: u.unitTypeId ?? '',
      gramsPerUnit: u.gramsPerUnit.toString(),
    })) ?? [],
    defaultCookingUnitId: cookingDefault,
    defaultShoppingUnitId: shoppingDefault,
  };
};

export const productFormDefaultValues: ProductFormValues = {
  name: "",
  categoryId: null,
  storageLocationIdOverride: null,
  kcal: "",
  protein: "",
  fat: "",
  carbs: "",
  units: [],
  defaultCookingUnitId: null,
  defaultShoppingUnitId: null,
};
