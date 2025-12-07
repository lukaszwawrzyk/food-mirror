import type { ProductOutput } from '../../../../api/gen/types.gen';

export interface ProductListItem extends ProductOutput {
  categoryName?: string | null;
}
