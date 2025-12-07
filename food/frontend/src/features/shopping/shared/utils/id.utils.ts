import type { ShoppingListItemViewOutput } from '../../../../api/gen/types.gen';
import type { ShoppingItemIdVM, ShoppingItemKind } from '../types/shoppingList.types';

const ID_SEPARATOR = ':';

const toKind = (input: string): ShoppingItemKind | null => {
  if (input === 'product') {
    return 'product';
  }
  if (input === 'uncatalogued') {
    return 'uncatalogued';
  }
  return null;
};

export const createShoppingItemId = (id: ShoppingListItemViewOutput['id']): ShoppingItemIdVM => {
  if ('productId' in id) {
    return {
      kind: 'product',
      productId: id.productId,
      raw: {
        type: 'product',
        productId: id.productId,
      },
    };
  }

  return {
    kind: 'uncatalogued',
    rawText: id.rawText,
    raw: {
      type: 'uncatalogued',
      rawText: id.rawText,
    },
  };
};

export const serializeShoppingItemId = (
  id: ShoppingItemIdVM | ShoppingListItemViewOutput['id'],
): string => {
  const normalized = 'kind' in id ? id : createShoppingItemId(id);

  if (normalized.kind === 'product') {
    return ['product', encodeURIComponent(normalized.productId ?? '')].join(ID_SEPARATOR);
  }

  return ['uncatalogued', encodeURIComponent(normalized.rawText ?? '')].join(ID_SEPARATOR);
};

export const parseShoppingItemId = (value: string): ShoppingItemIdVM | null => {
  if (!value) {
    return null;
  }

  const [kindPart, encoded] = value.split(ID_SEPARATOR);
  if (!kindPart || encoded === undefined) {
    return null;
  }

  const kind = toKind(kindPart);
  if (!kind) {
    return null;
  }

  const decoded = decodeURIComponent(encoded);

  if (kind === 'product') {
    if (!decoded) {
      return null;
    }
    return {
      kind,
      productId: decoded,
      raw: {
        type: 'product',
        productId: decoded,
      },
    };
  }

  return {
    kind,
    rawText: decoded,
    raw: {
      type: 'uncatalogued',
      rawText: decoded,
    },
  };
};
