import type {
  ProductAmountInput,
  ProductAmountOutput,
  ShoppingListItemViewOutput,
  ShoppingListViewOutput,
} from "../../../../api/gen/types.gen";
import {
  formatAmountAsGrams,
  getGramsValue,
} from "../../../../shared/utils/amount.utils";
import {
  formatInputValue,
  parseDecimalInput,
  GRAMS_SELECTION,
  buildUnitSelectionValue,
  parseUnitSelectionValue,
} from "../../../units";
import {
  createShoppingItemId,
  serializeShoppingItemId,
} from "../../shared/utils/id.utils";
import type {
  ItemDetailFormValues,
  ItemDetailSourceVM,
  ItemDetailVM,
} from "./itemDetail.types";

const normalizeGramsValue = (
  amount?: ProductAmountOutput | null
): string | undefined => {
  const grams = getGramsValue(amount);
  if (grams === null) {
    return undefined;
  }
  return grams.toString();
};

const createSourceVM = (
  source: ShoppingListItemViewOutput["sources"][number]
): ItemDetailSourceVM => ({
  recipeName: source.recipeName,
  plannedDate: source.plannedDate,
  gramsLabel: formatAmountAsGrams(source.amount),
  servings: source.servings ?? "0",
  imageThumbnail: source.imageThumbnail ?? null,
  raw: source,
});

export const createItemDetailVM = (
  item: ShoppingListItemViewOutput
): ItemDetailVM => {
  const id = createShoppingItemId(item.id);
  const sources = item.sources?.map(createSourceVM) ?? [];

  return {
    id,
    serializedId: serializeShoppingItemId(id),
    name: item.name,
    grams: normalizeGramsValue(item.amount),
    isBought: item.isBought,
    isOverridden: item.isOverridden,
    isPlanBased: sources.length > 0,
    sources,
    product: item.product ?? null,
    raw: item,
  };
};

export const findItemDetailVM = (
  list: ShoppingListViewOutput | null | undefined,
  serializedId: string | undefined
): ItemDetailVM | null => {
  if (!list || !serializedId) {
    return null;
  }

  for (const category of list.categories ?? []) {
    for (const item of category.items ?? []) {
      if (serializeShoppingItemId(item.id) === serializedId) {
        return createItemDetailVM(item);
      }
    }
  }

  return null;
};

export { computeGramsFromQuantity } from "../../../units";

export const deriveAmountFormValues = (
  item: ItemDetailVM | null
): Pick<ItemDetailFormValues, "quantity" | "unitSelection"> & {
  grams: string;
} => {
  if (!item) {
    return {
      quantity: "",
      unitSelection: GRAMS_SELECTION,
      grams: "",
    };
  }

  const amount = item.raw.amount ?? null;
  if (!amount) {
    const gramsValue = item.grams ?? "";
    return {
      quantity: gramsValue,
      unitSelection: GRAMS_SELECTION,
      grams: gramsValue,
    };
  }

  const grams = getGramsValue(amount);
  const normalizedGrams = grams == null ? "" : formatInputValue(grams);

  if (amount.unit.unitTypeId) {
    return {
      quantity: formatInputValue(amount.quantity),
      unitSelection: buildUnitSelectionValue(
        amount.unit.unitTypeId,
        amount.unit.gramsPerUnit
      ),
      grams: normalizedGrams,
    };
  }

  return {
    quantity: normalizedGrams,
    unitSelection: GRAMS_SELECTION,
    grams: normalizedGrams,
  };
};

export const createAmountInput = (
  quantity: string,
  unitSelection: string
): ProductAmountInput | null => {
  const quantityValue = parseDecimalInput(quantity ?? "");
  if (quantityValue == null || quantityValue <= 0) {
    return null;
  }

  const { unitTypeId, gramsPerUnit } = parseUnitSelectionValue(unitSelection);

  return {
    quantity: quantityValue,
    unit: {
      unitTypeId,
      gramsPerUnit,
    },
  };
};

export const createAmountInputFromFormValues = (
  values: ItemDetailFormValues
): ProductAmountInput | null =>
  createAmountInput(values.quantity ?? "", values.unitSelection);
