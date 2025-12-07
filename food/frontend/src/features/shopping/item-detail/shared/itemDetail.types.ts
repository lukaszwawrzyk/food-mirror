import type {
  ImageView,
  ProductOutput,
  ShoppingItemSourceViewOutput,
  ShoppingListItemViewOutput,
} from "../../../../api/gen/types.gen";
import type { ShoppingItemIdVM } from "../../shared/types/shoppingList.types";

export interface ItemDetailSourceVM {
  recipeName: string;
  plannedDate: string;
  gramsLabel: string;
  servings: string;
  imageThumbnail?: ImageView | null;
  raw: ShoppingItemSourceViewOutput;
}

export interface ItemDetailVM {
  id: ShoppingItemIdVM;
  serializedId: string;
  name: string;
  grams?: string;
  isBought: boolean;
  isOverridden: boolean;
  isPlanBased: boolean;
  sources: ItemDetailSourceVM[];
  product?: ProductOutput | null;
  raw: ShoppingListItemViewOutput;
}

export interface ItemDetailFormValues {
  name?: string;
  quantity: string;
  unitSelection: string;
  grams?: string;
  isBought: boolean;
}
