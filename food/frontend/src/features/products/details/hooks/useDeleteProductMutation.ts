import { useMutation } from '@tanstack/react-query';

import { deleteProduct as deleteProductApi } from '../../services/products.api';

interface UseDeleteProductMutationProps {
  productId: string;
}

/**
 * Handles product deletion mutation.
 * Minimal wrapper - deletion side effects (navigation, notifications)
 * are handled by the consuming component or middleware hook.
 */
export const useDeleteProductMutation = ({
  productId,
}: UseDeleteProductMutationProps) => {
  const deleteMutation = useMutation({
    mutationFn: () => deleteProductApi(productId),
  });

  return deleteMutation;
};
