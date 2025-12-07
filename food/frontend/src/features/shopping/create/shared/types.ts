import type { DateRange } from '../../../../api/gen/types.gen';

export type UnpurchasedItemIdVM =
  | {
      type: 'product';
      productId: string;
    }
  | {
      type: 'uncatalogued';
      rawText: string;
    };

export interface UnpurchasedItemVM {
  id: UnpurchasedItemIdVM;
  name: string;
  grams: string;
}

export interface CreateShoppingListFormValues {
  from: string;
  to: string;
  carryOver: boolean;
}

export interface CreateShoppingListVM {
  initialRange?: DateRange;
  unpurchased: UnpurchasedItemVM[];
}
