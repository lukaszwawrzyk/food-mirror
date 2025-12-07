import type { ProductAmountInput, ProductOutput } from '../../../../api/gen/types.gen';
import { GRAMS_SELECTION } from '../../item-detail/shared';

export type AddItemMode = 'product' | 'uncatalogued';

export interface ProductOptionVM {
  id: string;
  name: string;
  source?: ProductOutput;
}

export interface AddItemFormValues {
  mode: AddItemMode;
  product: ProductOptionVM | null;
  rawText: string;
  quantity: string;
  unitSelection: string;
}

export type AddItemTarget =
  | { type: 'product'; productId: string }
  | { type: 'uncatalogued'; rawText: string };

export interface AddItemSubmitPayload {
  target: AddItemTarget;
  amount?: ProductAmountInput | null;
  meta?: {
    name: string;
    categoryId?: string | null;
  };
}

export const createProductOptionVM = (product: ProductOutput): ProductOptionVM => ({
  id: product.id,
  name: product.name,
  source: product,
});

export const createDefaultFormValues = (): AddItemFormValues => ({
  mode: 'product',
  product: null,
  rawText: '',
  quantity: '',
  unitSelection: GRAMS_SELECTION,
});

export const getTargetFromFormValues = (values: AddItemFormValues): AddItemTarget => {
  if (values.mode === 'product' && values.product) {
    return { type: 'product', productId: values.product.id } as const;
  }

  return { type: 'uncatalogued', rawText: values.rawText.trim() } as const;
};
