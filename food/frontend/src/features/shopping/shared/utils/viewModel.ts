import type {
  ProductAmountOutput,
  ShoppingItemSourceViewOutput,
  ShoppingListCategoryViewOutput,
  ShoppingListItemViewOutput,
  ShoppingListViewOutput,
  UnitType,
} from "../../../../api/gen/types.gen";
import { getGramsValue } from "../../../../shared/utils/amount.utils";
import { formatInputValue, formatGramsWithSuffix } from "../../../units";
import type {
  ShoppingCategoryGroupVM,
  ShoppingItemSourceVM,
  ShoppingItemVM,
  ShoppingListVM,
} from "../types/shoppingList.types";
import { createShoppingItemId, serializeShoppingItemId } from "./id.utils";

// Helper to format amount with unit name or fallback to grams
const formatProductAmount = (
  amount: ProductAmountOutput | null | undefined,
  unitTypes: UnitType[]
): string => {
  if (!amount) return "";
  const quantity = amount.quantity;
  const unitTypeId = amount.unit.unitTypeId;

  if (unitTypeId) {
    const unitType = unitTypes.find((ut) => ut.id === unitTypeId);
    if (unitType) {
      return `${formatInputValue(quantity)} ${unitType.shortName ?? unitType.name}`;
    }
  }
  // Fallback to grams display if no specific unit type or not found
  const grams = getGramsValue(amount);
  if (grams === null) {
    return "";
  }
  return formatGramsWithSuffix(grams);
};

const createSourceVM = (
  source: ShoppingItemSourceViewOutput,
  unitTypes: UnitType[]
): ShoppingItemSourceVM => {
  const grams = getGramsValue(source.amount);
  return {
    recipeName: source.recipeName,
    plannedDate: source.plannedDate,
    quantityLabel: formatProductAmount(source.amount, unitTypes),
    quantityGrams: grams?.toString() ?? "",
    imageThumbnail: source.imageThumbnail ?? null,
    raw: source,
  };
};

const createItemVM = (
  item: ShoppingListItemViewOutput,
  unitTypes: UnitType[]
): ShoppingItemVM => {
  const id = createShoppingItemId(item.id);
  const grams = getGramsValue(item.amount);

  return {
    id,
    serializedId: serializeShoppingItemId(id),
    name: item.name,
    quantityLabel: formatProductAmount(item.amount, unitTypes),
    quantityGrams: grams?.toString() ?? "",
    isBought: item.isBought,
    isOverridden: item.isOverridden,
    sources: item.sources?.map((s) => createSourceVM(s, unitTypes)) ?? [],
    product: item.product ?? null,
    raw: item,
  };
};

const createGroupId = (
  group: ShoppingListCategoryViewOutput,
  index: number
): string => {
  const categoryId = group.category?.id;
  if (categoryId && categoryId.trim().length > 0) {
    return categoryId;
  }
  return `uncategorised-${index}`;
};

const createGroupVM = (
  group: ShoppingListCategoryViewOutput,
  index: number,
  unitTypes: UnitType[]
): ShoppingCategoryGroupVM => ({
  id: createGroupId(group, index),
  name: group.category?.name ?? null,
  categoryId: group.category?.id ?? null,
  items: group.items?.map((item) => createItemVM(item, unitTypes)) ?? [],
  raw: group,
});

export const createShoppingListVM = (
  list: ShoppingListViewOutput,
  unitTypes: UnitType[]
): ShoppingListVM => ({
  dateRange: list.dateRange,
  groups:
    list.categories?.map((group, index) =>
      createGroupVM(group, index, unitTypes)
    ) ?? [],
  raw: list,
});

const deriveUnitFromSources = (
  sources: ShoppingItemSourceVM[]
): { unitTypeId: string; gramsPerUnit: number } | null => {
  if (sources.length === 0) {
    return null;
  }

  const first = sources[0]?.raw.amount?.unit;
  if (!first?.unitTypeId) {
    return null;
  }

  const firstGrams = Number(first.gramsPerUnit);
  if (!Number.isFinite(firstGrams) || firstGrams <= 0) {
    return null;
  }

  const consistent = sources.every((source) => {
    const amount = source.raw.amount;
    if (!amount?.unit.unitTypeId) {
      return false;
    }
    const grams = Number(amount.unit.gramsPerUnit);
    if (!Number.isFinite(grams) || grams <= 0) {
      return false;
    }
    return (
      amount.unit.unitTypeId === first.unitTypeId &&
      Math.abs(grams - firstGrams) < 0.0001
    );
  });

  if (!consistent) {
    return null;
  }

  return {
    unitTypeId: first.unitTypeId,
    gramsPerUnit: firstGrams,
  };
};

const formatQuantityFromUnit = (
  totalGrams: number,
  unitTypeId: string,
  gramsPerUnit: number,
  unitTypes: UnitType[]
): string | null => {
  if (!Number.isFinite(totalGrams) || totalGrams <= 0) {
    return null;
  }
  if (!Number.isFinite(gramsPerUnit) || gramsPerUnit <= 0) {
    return null;
  }
  const quantity = totalGrams / gramsPerUnit;
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return null;
  }

  const unit = unitTypes.find((ut) => ut.id === unitTypeId);
  const unitLabel = unit?.shortName ?? unit?.name ?? unitTypeId;

  return unitLabel
    ? `${formatInputValue(quantity)} ${unitLabel}`
    : formatInputValue(quantity);
};

export const calculateOriginalQuantityFromSources = (
  item: ShoppingItemVM,
  unitTypes: UnitType[]
): string => {
  if (!item.isOverridden || item.sources.length === 0) {
    return "";
  }

  const totalGrams = item.sources.reduce((sum, source) => {
    const grams = getGramsValue(source.raw.amount) ?? 0;
    return sum + grams;
  }, 0);

  if (totalGrams === 0) {
    return "";
  }

  const consistentUnit = deriveUnitFromSources(item.sources);
  if (consistentUnit) {
    const formatted = formatQuantityFromUnit(
      totalGrams,
      consistentUnit.unitTypeId,
      consistentUnit.gramsPerUnit,
      unitTypes
    );
    if (formatted) {
      return formatted;
    }
  }

  const currentUnit = item.raw.amount?.unit;
  if (currentUnit?.unitTypeId) {
    const parsed = Number(currentUnit.gramsPerUnit);
    if (Number.isFinite(parsed) && parsed > 0) {
      const formatted = formatQuantityFromUnit(
        totalGrams,
        currentUnit.unitTypeId,
        parsed,
        unitTypes
      );
      if (formatted) {
        return formatted;
      }
    }
  }

  return formatGramsWithSuffix(totalGrams);
};
