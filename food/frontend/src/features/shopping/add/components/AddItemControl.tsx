import React from 'react';
import { toast } from 'sonner';

import { useApiErrorToast } from '../../../../shared/errors/useApiErrorToast';
import { useTranslation } from '../../../../core/i18n';
import { createAmountInput } from '../../item-detail/shared';
import { getTargetFromFormValues, type AddItemFormValues, type AddItemSubmitPayload } from '../shared/types';
import { useAddItem } from '../hooks/useAddItem';
import { useAddItemOpenState } from '../hooks/useAddItemOpenState';
import { AddItemOverlay } from './AddItemOverlay';

interface AddItemControlProps {
  disabled?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  existingProductIds?: Set<string>;
}

export const AddItemControl: React.FC<AddItemControlProps> = ({ disabled = false, open, onOpenChange, existingProductIds }) => {
  const { t } = useTranslation();
  const showApiErrorToast = useApiErrorToast();
  const uncontrolledState = useAddItemOpenState();
  const isControlled = open != null && onOpenChange != null;

  const currentOpen = isControlled ? (open as boolean) : uncontrolledState.open;
  const setOpen = isControlled ? (onOpenChange as (open: boolean) => void) : uncontrolledState.setOpen;

  const lastActiveElementRef = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    if (disabled && currentOpen) {
      setOpen(false);
    }
  }, [currentOpen, disabled, setOpen]);

  const mutation = useAddItem({
    onError: (error) => {
      showApiErrorToast(error);
    },
    onSuccess: (result) => {
      if (result === 'queued') {
        toast.info(t('shopping.latest.offline.queuedAdd'));
      } else {
        toast.success(t('shopping.latest.add.success'));
      }
    },
  });

  const restoreFocus = React.useCallback(() => {
    const element = lastActiveElementRef.current;
    if (element && document.contains(element)) {
      element.focus();
    }
    lastActiveElementRef.current = null;
  }, []);

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) {
        const activeElement = document.activeElement;
        if (activeElement instanceof HTMLElement) {
          lastActiveElementRef.current = activeElement;
        }
        setOpen(true);
        return;
      }

      if (mutation.isPending) {
        return;
      }

      setOpen(false);
      restoreFocus();
    },
    [mutation.isPending, restoreFocus, setOpen],
  );

  const handleSubmit = React.useCallback(
    async (values: AddItemFormValues) => {
      const target = getTargetFromFormValues(values);
      const amount = createAmountInput(values.quantity, values.unitSelection);

      if (target.type === 'product' && !amount) {
        return;
      }

      const payload: AddItemSubmitPayload = {
        target,
        ...(amount ? { amount } : {}),
        meta: {
          name:
            target.type === 'product'
              ? values.product?.name ?? values.product?.id ?? 'Produkt'
              : target.rawText,
          categoryId: target.type === 'product' ? values.product?.source?.categoryId ?? null : null,
        },
      };

      try {
        await mutation.mutateAsync(payload);
        setOpen(false);
        restoreFocus();
      } catch {
        // Errors are handled by the mutation onError callback.
      }
    },
    [mutation, restoreFocus, setOpen],
  );

  const handleCancel = React.useCallback(() => {
    setOpen(false);
    restoreFocus();
  }, [restoreFocus, setOpen]);

  const formDisabled = disabled || mutation.isPending;

  if (!currentOpen) {
    return null;
  }

  const formProps = {
    open: currentOpen,
    onOpenChange: handleOpenChange,
    pending: mutation.isPending,
    onSubmit: handleSubmit,
    onCancel: handleCancel,
    disabled: formDisabled,
    existingProductIds,
  } as const;

  return <AddItemOverlay {...formProps} />;
};
