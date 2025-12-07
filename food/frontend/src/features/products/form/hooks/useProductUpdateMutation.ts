import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';

import { useTranslation } from '../../../../core/i18n';
import { useApiErrorHandler } from '../../../../shared/errors/useApiErrorHandler';
import { ApiError } from '../../../../shared/errors/ApiError';
import {
  categoryQueryMatcher,
  extractProductDuplicateConflict,
  mapFormToUpdateRequest,
  type ProductDuplicateConflict,
} from '../utils/productForm.utils';
import {
  stripProductsOriginState,
} from '../../shared/utils/historyState.utils';
import { DEFAULT_PRODUCTS_SEARCH, sanitizeProductsSearch } from '../../shared/utils/listState.url';
import type { HistoryState } from '@tanstack/react-router';
import type { ProductFormValues } from '../utils/productForm.utils';
import { useUpdateProduct } from '../../services/products.queries';
import { shoppingLatestListQueryKey } from '../../../shopping/services/shopping.queries';

interface UseProductUpdateMutationProps {
  productId: string;
  originSearch?: any;
  onDuplicateConflict?: (conflict: ProductDuplicateConflict) => void;
  form?: any; // React Hook Form instance
}

/**
 * Handles product update mutation with error handling, validation, and navigation.
 * Wraps the base update mutation with custom error handling for duplicate conflicts.
 */
export const useProductUpdateMutation = ({
  productId,
  originSearch,
  onDuplicateConflict,
  form,
}: UseProductUpdateMutationProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const handleApiError = useApiErrorHandler(form);

  const updateMutation = useUpdateProduct();

  const handleUpdateMutation = async (values: ProductFormValues) => {
    try {
      const result = await updateMutation.mutateAsync({
        id: productId,
        data: mapFormToUpdateRequest(values),
      });

      toast.success(t('products.details.toastSaved'));

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['product', productId] }),
        queryClient.invalidateQueries({ queryKey: ['products'] }),
        queryClient.invalidateQueries({ predicate: categoryQueryMatcher }),
        queryClient.invalidateQueries({ queryKey: shoppingLatestListQueryKey }),
      ]);

      const nextSearch = sanitizeProductsSearch(originSearch ?? DEFAULT_PRODUCTS_SEARCH);
      await navigate({
        to: '/products',
        search: nextSearch,
        state: (previous: HistoryState | undefined) => {
          const base = stripProductsOriginState(previous);
          base.newId = result.id;
          return base;
        },
      });

      return result;
    } catch (error) {
      if (error instanceof ApiError) {
        const conflict = extractProductDuplicateConflict(error);
        if (conflict) {
          if (form) {
            form.setError('name', {
              message: t('products.form.validation.duplicateName'),
            });
          }
          onDuplicateConflict?.(conflict);
          throw error;
        }
      }
      if (handleApiError) {
        handleApiError(error);
      }
      throw error;
    }
  };

  return {
    ...updateMutation,
    mutateAsync: handleUpdateMutation,
    mutate: (values: ProductFormValues) => {
      void handleUpdateMutation(values).catch(() => {
        // Error handling already done in handleUpdateMutation
      });
    },
  };
};
