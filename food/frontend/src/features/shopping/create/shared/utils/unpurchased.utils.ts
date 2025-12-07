import type { ShoppingListItemOutput } from '../../../../../api/gen/types.gen';
import { formatAmountAsGrams } from '../../../../../shared/utils/amount.utils';
import type { UnpurchasedItemIdVM, UnpurchasedItemVM } from '../types';

const isProductItem = (
  item: ShoppingListItemOutput,
): item is ShoppingListItemOutput & { id: { type: 'product'; productId: string } } => {
  return item.id.type === 'product';
};

const isUncataloguedItem = (
  item: ShoppingListItemOutput,
): item is ShoppingListItemOutput & { id: { type: 'uncatalogued'; rawText: string } } => {
  return item.id.type === 'uncatalogued';
};

export const collectProductIds = (items: ShoppingListItemOutput[]): string[] => {
  const productIds = new Set<string>();

  for (const item of items) {
    if (isProductItem(item)) {
      productIds.add(item.id.productId);
    }
  }

  return Array.from(productIds);
};

const mapId = (item: ShoppingListItemOutput): UnpurchasedItemIdVM => {
  if (isProductItem(item)) {
    return {
      type: 'product',
      productId: item.id.productId,
    };
  }

  return {
    type: 'uncatalogued',
    rawText: isUncataloguedItem(item) ? item.id.rawText : '',
  };
};

const resolveName = (
  item: ShoppingListItemOutput,
  productNameMap: Map<string, string>,
): string => {
  if (isProductItem(item)) {
    return productNameMap.get(item.id.productId) ?? '';
  }

  const rawText = isUncataloguedItem(item) ? item.id.rawText.trim() : '';
  return rawText.length > 0 ? rawText : '';
};

export const mapToUnpurchasedItemsVM = (
  items: ShoppingListItemOutput[],
  productNameMap: Map<string, string>,
): UnpurchasedItemVM[] => {
  return items.map((item) => ({
    id: mapId(item),
    name: resolveName(item, productNameMap),
    grams: formatAmountAsGrams(item.amount),
  }));
};
