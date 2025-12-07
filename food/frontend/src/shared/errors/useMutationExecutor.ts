import React from 'react';
import { toast } from 'sonner';

import { useApiErrorToast } from './useApiErrorToast';
import { ApiError } from './ApiError';

interface MutationExecutionOptions<TResult, TVariables> {
  successToast?: string | ((result: TResult, variables: TVariables) => string);
  onConflict?: (variables: TVariables) => void | Promise<void>;
  onFinally?: (variables: TVariables) => void | Promise<void>;
}

/**
 * Hook that provides a unified way to execute mutations with automatic error handling and success toasts.
 *
 * Features:
 * - Automatic success toast on mutation success
 * - Automatic error toast via backend error messages
 * - Optional conflict handling (409 status) for specific UI flows
 * - Optional cleanup callback (finally block)
 *
 * @example
 * ```typescript
 * const execute = useMutationExecutor();
 *
 * // Simple usage
 * await execute(deleteProduct.mutateAsync, productId, {
 *   successToast: t('products.deleted', { name: product.name }),
 * });
 *
 * // With conflict handling
 * await execute(deleteProduct.mutateAsync, productId, {
 *   successToast: t('products.deleted'),
 *   onConflict: () => setRestrictDialogOpen(true),
 * });
 * ```
 */
export const useMutationExecutor = () => {
  const showApiErrorToast = useApiErrorToast();

  return React.useCallback(
    async <TResult, TVariables>(
      mutationFn: (variables: TVariables) => Promise<TResult>,
      variables: TVariables,
      options: MutationExecutionOptions<TResult, TVariables> = {}
    ): Promise<TResult | undefined> => {
      const {
        successToast,
        onConflict,
        onFinally,
      } = options;

      try {
        const result = await mutationFn(variables);

        if (successToast) {
          const message = typeof successToast === 'function'
            ? successToast(result, variables)
            : successToast;
          toast.success(message);
        }

        return result;
      } catch (error: unknown) {
        // Handle 409 conflict with specific UI flow (e.g., opening a dialog)
        if (error instanceof ApiError && error.status === 409 && onConflict) {
          await onConflict(variables);
          return undefined;
        }

        // Default error handling - show backend error message
        showApiErrorToast(error as Error);
        return undefined;
      } finally {
        if (onFinally) {
          await onFinally(variables);
        }
      }
    },
    [showApiErrorToast]
  );
};
