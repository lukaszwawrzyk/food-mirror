import React from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { Dialog, DialogHeader, DialogTitle } from '../../../../shared/components/ui/dialog';
import { ModalSurface } from '../../../../shared/components/layout/Modal';
import { VStack } from '../../../../shared/components/layout';
import { InlineStatus } from '../../../../shared/components/feedback/InlineStatus';
import { Button } from '../../../../shared/components/ui/button';
import { ConfirmDialog } from '../../../../shared/components/dialogs';

import { useTranslation } from '../../../../core/i18n';
import { useMobileLayout } from '../../../../shared/hooks/useMobileLayout';
import { useApiErrorToast } from '../../../../shared/errors/useApiErrorToast';
import {
  shoppingLatestListQueryKey,
  useChangeItemBoughtStatusMutation,
  useShoppingLatestListQuery,
} from '../../services/shopping.queries';
import {
  useChangeItemAmountMutation,
  useChangeUncataloguedItemNameMutation,
  useRemoveItemMutation,
  useResetItemAmountMutation,
} from '../services';
import { ItemDetailForm, gramsUpperBound } from './ItemDetailForm';
import {
  createAmountInputFromFormValues,
  deriveAmountFormValues,
  findItemDetailVM,
  type ItemDetailFormValues,
  type ItemDetailVM,
} from '../shared';
import { useShoppingUnitSelection } from '../../shared';
import {
  parseDecimalInput,
  formatInputValue,
  GRAMS_SELECTION,
  parseUnitSelectionValue,
} from '../../../units';
import { getGramsValue } from '../../../../shared/utils/amount.utils';

const gramsValuesEqual = (
  left: string | null | undefined,
  right: string | null | undefined,
): boolean => {
  const leftTrimmed = (left ?? '').trim();
  const rightTrimmed = (right ?? '').trim();

  if (!leftTrimmed && !rightTrimmed) {
    return true;
  }

  if (!leftTrimmed || !rightTrimmed) {
    return false;
  }

  const leftParsed = parseDecimalInput(leftTrimmed);
  const rightParsed = parseDecimalInput(rightTrimmed);

  if (leftParsed == null || rightParsed == null) {
    return leftTrimmed === rightTrimmed;
  }

  return Math.abs(leftParsed - rightParsed) <= 0.0001;
};

const computePlanGrams = (item: ItemDetailVM | null): string => {
  if (!item || !item.isPlanBased) {
    return '';
  }

  const total = item.sources.reduce((acc, source) => {
    const value = getGramsValue(source.raw.amount) ?? 0;
    return acc + value;
  }, 0);

  return total > 0 ? total.toString() : '';
};

export const ItemDetailOverlay: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const search = useSearch({ from: '/shopping' }) as Record<string, unknown> & { item?: string };
  const queryClient = useQueryClient();
  const showApiErrorToast = useApiErrorToast();
  const isMobile = useMobileLayout();

  const isOpen = typeof search.item === 'string' && search.item.trim().length > 0;

  const shoppingQuery = useShoppingLatestListQuery();

  const rawSearchItem = typeof search.item === 'string' ? search.item.trim() : '';
  const normalizedSearchItem = rawSearchItem.length > 0 ? rawSearchItem : null;

  const itemDetail = React.useMemo(
    () => (shoppingQuery.data && normalizedSearchItem
      ? findItemDetailVM(shoppingQuery.data, normalizedSearchItem)
      : null),
    [normalizedSearchItem, shoppingQuery.data],
  );

  const itemDetailRef = React.useRef<ItemDetailVM | null>(null);
  itemDetailRef.current = itemDetail;

  const amountDefaults = React.useMemo(() => deriveAmountFormValues(itemDetail), [itemDetail]);

  const availableUnitOptions = useShoppingUnitSelection(
    itemDetail?.product?.units?.allUnits,
    amountDefaults.unitSelection,
  );

  const formSchema = React.useMemo(
    () =>
      z
        .object({
          name: z.string().optional(),
          quantity: z.string(),
          unitSelection: z.string(),
          grams: z.string(),
          isBought: z.boolean(),
        })
        .superRefine((values, ctx) => {
          const current = itemDetailRef.current;
          if (!current) {
            return;
          }

          if (current.id.kind === 'uncatalogued') {
            const trimmed = (values.name ?? '').trim();
            if (trimmed.length === 0) {
              ctx.addIssue({
                path: ['name'],
                code: z.ZodIssueCode.custom,
                message: t('shopping.latest.detail.validation.nameRequired'),
              });
            }
          }

          const normalized = values.grams.trim();
          const allowEmpty = current.id.kind === 'uncatalogued';

          if (normalized.length === 0) {
            if (!allowEmpty) {
              ctx.addIssue({
                path: ['grams'],
                code: z.ZodIssueCode.custom,
                message: t('shopping.latest.detail.validation.gramsRequired'),
              });
            }
            return;
          }

          const parsed = parseDecimalInput(values.grams);

          if (parsed == null) {
            ctx.addIssue({
              path: ['grams'],
              code: z.ZodIssueCode.custom,
              message: t('shopping.latest.detail.validation.gramsInvalid'),
            });
            return;
          }

          if (parsed <= 0) {
            ctx.addIssue({
              path: ['grams'],
              code: z.ZodIssueCode.custom,
              message: t('shopping.latest.detail.validation.gramsPositive'),
            });
          }

          if (parsed > gramsUpperBound) {
            ctx.addIssue({
              path: ['grams'],
              code: z.ZodIssueCode.custom,
              message: t('shopping.latest.detail.validation.gramsTooHigh'),
            });
          }
        }),
    [t],
  );

  const form = useForm<ItemDetailFormValues>({
    mode: 'onChange',
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      quantity: '',
      unitSelection: GRAMS_SELECTION,
      grams: '',
      isBought: false,
    },
  });

  const [nameDraft, setNameDraft] = React.useState('');
  const [gramsDraft, setGramsDraft] = React.useState('');
  const [isBoughtDraft, setIsBoughtDraft] = React.useState(false);
  const [derivedIsOverridden, setDerivedIsOverridden] = React.useState(false);
  const [amountInteraction, setAmountInteraction] =
    React.useState<'initial' | 'edited' | 'reset'>('initial');
  const [submitPending, setSubmitPending] = React.useState(false);
  const [removeDialogOpen, setRemoveDialogOpen] = React.useState(false);

  const planGramsValue = React.useMemo(() => computePlanGrams(itemDetail), [itemDetail]);

  React.useEffect(() => {
    if (!itemDetail) {
      form.reset(
        {
          name: '',
          quantity: '',
          unitSelection: GRAMS_SELECTION,
          grams: '',
          isBought: false,
        },
        { keepDirty: false, keepTouched: false },
      );
      setNameDraft('');
      setGramsDraft('');
      setIsBoughtDraft(false);
      setDerivedIsOverridden(false);
      setAmountInteraction('initial');
      return;
    }

    form.reset(
      {
        name: itemDetail.id.kind === 'uncatalogued' ? itemDetail.name : undefined,
        quantity: amountDefaults.quantity,
        unitSelection: amountDefaults.unitSelection,
        grams: amountDefaults.grams,
        isBought: itemDetail.isBought,
      },
      { keepDirty: false, keepTouched: false },
    );

    setNameDraft(itemDetail.id.kind === 'uncatalogued' ? itemDetail.name : '');
    setGramsDraft(amountDefaults.grams);
    setIsBoughtDraft(itemDetail.isBought);
    setDerivedIsOverridden(itemDetail.isPlanBased ? itemDetail.isOverridden : false);
    setAmountInteraction('initial');
  }, [amountDefaults, form, itemDetail]);

  React.useEffect(() => {
    setRemoveDialogOpen(false);
  }, [itemDetail]);

  const lastActiveElementRef = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    if (!isOpen) {
      return;
    }
    const activeElement = document.activeElement;
    if (activeElement instanceof HTMLElement) {
      lastActiveElementRef.current = activeElement;
    }
  }, [isOpen]);

  const handleRestoreFocus = React.useCallback(() => {
    const element = lastActiveElementRef.current;
    if (element && document.contains(element)) {
      element.focus();
    }
    lastActiveElementRef.current = null;
  }, []);

  const handleClose = React.useCallback(() => {
    if (!isOpen) {
      return;
    }

    void navigate({
      to: '/shopping',
      replace: true,
      search: (current) => {
        const currentState =
          current && typeof current === 'object'
            ? { ...(current as Record<string, unknown>) }
            : {};
        delete currentState.item;
        return currentState as Record<string, unknown>;
      },
    });

    window.requestAnimationFrame(() => {
      handleRestoreFocus();
    });
  }, [handleRestoreFocus, isOpen, navigate]);

  const changeAmountMutation = useChangeItemAmountMutation();
  const resetAmountMutation = useResetItemAmountMutation();
  const renameItemMutation = useChangeUncataloguedItemNameMutation();
  const changeBoughtMutation = useChangeItemBoughtStatusMutation();

  const removeItemMutation = useRemoveItemMutation({
    onError: (error) => {
      showApiErrorToast(error);
    },
    onSuccess: () => {
      toast.success(t('shopping.latest.detail.remove.success'));
      handleClose();
    },
  });

  const handleNameChange = React.useCallback((value: string) => {
    setNameDraft(value);
  }, []);

  const handleGramsChange = React.useCallback(
    (value: string) => {
      setGramsDraft(value);
      if (!itemDetail || !itemDetail.isPlanBased) {
        setAmountInteraction('edited');
        return;
      }

      const trimmed = value.trim();
      if (!trimmed) {
        setDerivedIsOverridden(false);
      } else if (planGramsValue && gramsValuesEqual(planGramsValue, trimmed)) {
        setDerivedIsOverridden(false);
      } else {
        setDerivedIsOverridden(true);
      }
      setAmountInteraction('edited');
    },
    [itemDetail, planGramsValue],
  );

  const handleToggleBought = React.useCallback((next: boolean) => {
    setIsBoughtDraft(next);
  }, []);

  const handleResetAmount = React.useCallback(() => {
    if (!itemDetail || !itemDetail.isPlanBased || !planGramsValue) {
      return;
    }

    const normalizedPlanGrams = formatInputValue(planGramsValue);
    const currentSelection = form.getValues('unitSelection') || GRAMS_SELECTION;
    const parsedPlan = parseDecimalInput(planGramsValue);
    const { unitTypeId, gramsPerUnit } = parseUnitSelectionValue(currentSelection);

    let nextUnitSelection = currentSelection;
    let nextQuantity = normalizedPlanGrams;

    if (
      unitTypeId &&
      parsedPlan != null &&
      Number.isFinite(gramsPerUnit) &&
      gramsPerUnit > 0
    ) {
      const quantity = parsedPlan / gramsPerUnit;
      if (quantity > 0) {
        nextQuantity = formatInputValue(quantity);
      }
    } else {
      nextUnitSelection = GRAMS_SELECTION;
    }

    form.setValue('unitSelection', nextUnitSelection, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    });
    form.setValue('quantity', nextQuantity, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    });
    form.setValue('grams', normalizedPlanGrams, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    });
    setGramsDraft(normalizedPlanGrams);
    setDerivedIsOverridden(false);
    setAmountInteraction('reset');
  }, [form, itemDetail, planGramsValue]);

  const handleRemove = React.useCallback(async () => {
    if (!itemDetail) {
      return;
    }

    try {
      await removeItemMutation.mutateAsync({
        id: itemDetail.id.raw,
      });
    } catch {
      // handled in mutation callbacks
    }
  }, [itemDetail, removeItemMutation]);

  const handleSubmit = React.useCallback(
    async (values: ItemDetailFormValues) => {
      if (!itemDetail || submitPending) {
        return;
      }

      setSubmitPending(true);

      let currentItemId = itemDetail.id.raw;

      const trimmedName = (values.name ?? '').trim();
      const normalizedGrams = (values.grams ?? '').trim();
      const amountInput = createAmountInputFromFormValues(values);

      const initialName =
        itemDetail.id.kind === 'uncatalogued' ? itemDetail.name.trim() : '';
      const initialGrams = (itemDetail.grams ?? '').trim();
      const gramsChanged = !gramsValuesEqual(initialGrams, normalizedGrams);
      const boughtChanged = values.isBought !== itemDetail.isBought;
      const shouldRename =
        itemDetail.id.kind === 'uncatalogued' &&
        trimmedName.length > 0 &&
        trimmedName !== initialName;

      const shouldReset =
        itemDetail.id.kind === 'product' &&
        itemDetail.isPlanBased &&
        itemDetail.isOverridden &&
        !derivedIsOverridden &&
        (amountInteraction === 'reset' ||
          gramsValuesEqual(planGramsValue, normalizedGrams));

      const shouldChangeAmount = gramsChanged && !shouldReset;

      try {
        if (shouldRename) {
          if (!('rawText' in currentItemId)) {
            throw new Error('Unexpected item type for rename');
          }
          await renameItemMutation.mutateAsync({
            oldName: currentItemId.rawText ?? '',
            newName: trimmedName,
          });
          currentItemId = {
            type: 'uncatalogued',
            rawText: trimmedName,
          };
        }

        if (shouldReset) {
          await resetAmountMutation.mutateAsync({
            id: currentItemId,
          });
        } else if (shouldChangeAmount) {
          await changeAmountMutation.mutateAsync({
            id: currentItemId,
            amount: amountInput,
          });
        }

        if (boughtChanged) {
          await changeBoughtMutation.mutateAsync({
            id: currentItemId,
            isBought: values.isBought,
          });
        }

        toast.success(t('shopping.latest.detail.actions.saveSuccess'));
        handleClose();
      } catch (error) {
        showApiErrorToast(error);
      } finally {
        setSubmitPending(false);
        await queryClient.invalidateQueries({ queryKey: shoppingLatestListQueryKey });
      }
    },
    [
      amountInteraction,
      changeAmountMutation,
      changeBoughtMutation,
      derivedIsOverridden,
      handleClose,
      itemDetail,
      planGramsValue,
      queryClient,
      renameItemMutation,
      resetAmountMutation,
      showApiErrorToast,
      submitPending,
      t,
    ],
  );

  const hasChanges = React.useMemo(() => {
    if (!itemDetail) {
      return false;
    }

    const trimmedName = (nameDraft ?? '').trim();
    const initialName =
      itemDetail.id.kind === 'uncatalogued' ? itemDetail.name.trim() : '';

    const nameChanged =
      itemDetail.id.kind === 'uncatalogued' &&
      trimmedName.length > 0 &&
      trimmedName !== initialName;

    const gramsChanged = !gramsValuesEqual(itemDetail.grams ?? '', gramsDraft);

    const boughtChanged = isBoughtDraft !== itemDetail.isBought;

    const overrideChanged = itemDetail.isPlanBased
      ? derivedIsOverridden !== itemDetail.isOverridden
      : false;

    return nameChanged || gramsChanged || boughtChanged || overrideChanged;
  }, [derivedIsOverridden, gramsDraft, isBoughtDraft, itemDetail, nameDraft]);

  if (!isOpen) {
    return null;
  }

  const isLoading = shoppingQuery.isPending && !shoppingQuery.data;
  const isError = shoppingQuery.isError;

  const canReset =
    itemDetail != null &&
    itemDetail.id.kind === 'product' &&
    itemDetail.isPlanBased &&
    derivedIsOverridden;

  const { isValid } = form.formState;
  const confirmDisabled = !isValid || !hasChanges;

  const hasBlockingPending = submitPending || removeItemMutation.isPending;
  const showNotFound = !isLoading && (isError || !itemDetail);

  return (
    <>
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open && !hasBlockingPending) {
            handleClose();
          }
        }}
      >
        <ModalSurface
          mobileMode={isMobile ? 'drawer' : 'dialog'}
          onInteractOutside={(event) => {
            if (hasBlockingPending) {
              event.preventDefault();
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>{t('shopping.latest.detail.overlayTitle')}</DialogTitle>
          </DialogHeader>

          {isLoading ? (
            <InlineStatus loading message={t('shopping.latest.detail.loading')} />
          ) : null}

          {showNotFound ? (
            <VStack gap={4}>
              <InlineStatus loading={false} message={t('shopping.latest.detail.notFound')} />
              <div>
                <Button type="button" variant="outline" onClick={handleClose}>
                  {t('shopping.latest.detail.actions.close')}
                </Button>
              </div>
            </VStack>
          ) : null}

          {!isLoading && itemDetail ? (
            <ItemDetailForm
              item={itemDetail}
              form={form}
              canReset={canReset}
              isSubmitPending={submitPending}
              isRemovePending={removeItemMutation.isPending}
              confirmDisabled={confirmDisabled}
              onNameChange={handleNameChange}
              onGramsChange={handleGramsChange}
              onToggleBought={handleToggleBought}
              onReset={handleResetAmount}
              onRemove={() => setRemoveDialogOpen(true)}
              onCancel={handleClose}
              onConfirm={handleSubmit}
              availableUnits={availableUnitOptions}
            />
          ) : null}
        </ModalSurface>
      </Dialog>

      <ConfirmDialog
        open={removeDialogOpen}
        onOpenChange={(open) => {
          if (!open && !removeItemMutation.isPending) {
            setRemoveDialogOpen(false);
          } else {
            setRemoveDialogOpen(open);
          }
        }}
        title={t('shopping.latest.detail.remove.title')}
        description={t('shopping.latest.detail.remove.description')}
        cancelText={t('shopping.latest.detail.remove.cancel')}
        confirmText={t('shopping.latest.detail.remove.confirm')}
        confirmPendingText={t('shopping.latest.detail.remove.pending')}
        onConfirm={handleRemove}
        isPending={removeItemMutation.isPending}
        variant="destructive"
      />
    </>
  );
};
