import type {
  DateRange,
  ImageView,
  ProductOutput,
  ShoppingItemSourceViewOutput,
  ShoppingListCategoryViewOutput,
  ShoppingListItemViewOutput,
  ShoppingListViewOutput,
} from "../../../../api/gen/types.gen";

export type ShoppingItemKind = "product" | "uncatalogued";

export interface ShoppingItemIdVM {
  kind: ShoppingItemKind;
  productId?: string;
  rawText?: string;
  raw: ShoppingListItemViewOutput["id"];
}

export interface ShoppingItemSourceVM {
  recipeName: string;
  plannedDate: string;
  quantityLabel: string;
  quantityGrams: string;
  imageThumbnail?: ImageView | null;
  raw: ShoppingItemSourceViewOutput;
}

export interface ShoppingItemVM {
  id: ShoppingItemIdVM;
  serializedId: string;
  name: string;
  quantityLabel: string;
  quantityGrams: string;
  isBought: boolean;
  isOverridden: boolean;
  sources: ShoppingItemSourceVM[];
  product?: ProductOutput | null;
  raw: ShoppingListItemViewOutput;
}

export interface ShoppingCategoryGroupVM {
  id: string;
  name: string | null;
  categoryId?: string | null;
  items: ShoppingItemVM[];
  raw: ShoppingListCategoryViewOutput;
}

export interface ShoppingListVM {
  dateRange: DateRange;
  groups: ShoppingCategoryGroupVM[];
  raw: ShoppingListViewOutput;
}
