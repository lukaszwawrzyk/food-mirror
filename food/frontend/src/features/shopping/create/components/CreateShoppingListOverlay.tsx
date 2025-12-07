import React from 'react';
import { Dialog, DialogHeader, DialogTitle } from '../../../../shared/components/ui/dialog';
import { ModalSurface } from '../../../../shared/components/layout/Modal';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { toast } from 'sonner';

import type { DateRange } from '../../../../api/gen/types.gen';
import { useTranslation } from '../../../../core/i18n';
import { useApiErrorToast } from '../../../../shared/errors/useApiErrorToast';
import { InlineStatus } from '../../../../shared/components/feedback/InlineStatus';
import { CreateShoppingListForm } from './CreateShoppingListForm';
import { useCreateShoppingListMutation, useUnpurchasedItemsQuery } from '../services';

interface CreateShoppingListSearch {
  from?: string;
  to?: string;
}

const toInitialRange = (search: CreateShoppingListSearch): DateRange | undefined => {
  if (search.from && search.to) {
    return {
      startDate: search.from,
      endDate: search.to,
    };
  }

  if (search.from) {
    return {
      startDate: search.from,
      endDate: search.from,
    };
  }

  if (search.to) {
    return {
      startDate: search.to,
      endDate: search.to,
    };
  }

  return undefined;
};

export const CreateShoppingListOverlay: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const parentSearch = useSearch({ from: '/shopping' });
  const overlaySearch = useSearch({ from: '/shopping/new' }) as CreateShoppingListSearch;
  const showApiErrorToast = useApiErrorToast();
  const lastActiveElementRef = React.useRef<HTMLElement | null>(null);
  const parentSearchRef = React.useRef(parentSearch);

  React.useEffect(() => {
    parentSearchRef.current = parentSearch;
  }, [parentSearch]);

  React.useLayoutEffect(() => {
    const activeElement = document.activeElement;
    if (activeElement instanceof HTMLElement) {
      lastActiveElementRef.current = activeElement;
    }
  }, []);

  const unpurchasedQuery = useUnpurchasedItemsQuery();

  React.useEffect(() => {
    if (unpurchasedQuery.isError) {
      showApiErrorToast(unpurchasedQuery.error);
    }
  }, [showApiErrorToast, unpurchasedQuery.error, unpurchasedQuery.isError]);

  const createMutation = useCreateShoppingListMutation({
    onError: (error) => {
      showApiErrorToast(error);
    },
  });

  const handleRestoreFocus = React.useCallback(() => {
    const element = lastActiveElementRef.current;
    if (element && document.contains(element)) {
      element.focus();
    }
    lastActiveElementRef.current = null;
  }, []);

  const handleClose = React.useCallback(() => {
    if (createMutation.isPending) {
      return;
    }

    const searchState = parentSearchRef.current;

    void navigate({
      to: '/shopping',
      replace: true,
      search: () => searchState,
    });

    window.requestAnimationFrame(() => {
      handleRestoreFocus();
    });
  }, [createMutation.isPending, handleRestoreFocus, navigate]);

  const unpurchasedItems = unpurchasedQuery.data ?? [];
  const initialCarry = unpurchasedItems.length > 0;
  const initialRange = React.useMemo(() => toInitialRange(overlaySearch), [overlaySearch]);

  const handleSubmit = React.useCallback(
    async (values: { from: string; to: string; carryOver: boolean }) => {
      const effectiveCarryOver = values.carryOver && unpurchasedItems.length > 0;

      await createMutation.mutateAsync({
        dateRange: {
          startDate: values.from,
          endDate: values.to,
        },
        carryOverUnpurchased: effectiveCarryOver,
      });

      toast.success(t('shopping.latest.create.success'));
      handleClose();
    },
    [createMutation, handleClose, t, unpurchasedItems.length],
  );

  return (
    <Dialog
      open
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          handleClose();
        }
      }}
    >
      <ModalSurface
        maxWidth="default"
        mobileMode="drawer"
        onInteractOutside={(event) => {
          if (createMutation.isPending) {
            event.preventDefault();
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>{t('shopping.latest.create.overlayTitle')}</DialogTitle>
        </DialogHeader>

        {unpurchasedQuery.isPending ? (
          <InlineStatus loading message={t('shopping.latest.create.preview.loading')} />
        ) : null}
        {unpurchasedQuery.isError ? (
          <InlineStatus loading={false} message={t('shopping.latest.create.preview.error')} />
        ) : null}

        <CreateShoppingListForm
          initialRange={initialRange}
          initialCarry={initialCarry}
          unpurchased={unpurchasedItems}
          pending={createMutation.isPending}
          onSubmit={handleSubmit}
          onCancel={handleClose}
        />
      </ModalSurface>
    </Dialog>
  );
};
