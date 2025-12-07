import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { useTranslation } from '../../../../core/i18n';
import { useApiErrorToast } from '../../../../shared/errors/useApiErrorToast';
import {
  archiveProduct as archiveProductApi,
  unarchiveProduct as unarchiveProductApi,
} from '../../services/products.api';

interface UseArchiveProductMutationProps {
  productId: string;
}

/**
 * Handles archive/unarchive mutations with query invalidation and toast notifications.
 */
export const useArchiveProductMutation = ({
  productId,
}: UseArchiveProductMutationProps) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const showApiErrorToast = useApiErrorToast();

  const archiveMutation = useMutation({
    mutationFn: () => archiveProductApi(productId),
    onSuccess: async (updated) => {
      queryClient.setQueryData(['product', productId], updated);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['product', productId] }),
        queryClient.invalidateQueries({ queryKey: ['products'] }),
      ]);
      toast.success(t('products.details.toastArchived', { name: updated.name }));
    },
    onError: (error: unknown) => {
      showApiErrorToast(error);
    },
  });

  const unarchiveMutation = useMutation({
    mutationFn: () => unarchiveProductApi(productId),
    onSuccess: async (updated) => {
      queryClient.setQueryData(['product', productId], updated);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['product', productId] }),
        queryClient.invalidateQueries({ queryKey: ['products'] }),
      ]);
      toast.success(t('products.details.toastUnarchived', { name: updated.name }));
    },
    onError: (error: unknown) => {
      showApiErrorToast(error);
    },
  });

  return {
    archiveMutation,
    unarchiveMutation,
  };
};
