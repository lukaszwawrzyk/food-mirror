import React from 'react';
import type { CheckedState } from '@radix-ui/react-checkbox';
import type { UseFormReturn } from 'react-hook-form';
import { ChevronDownIcon, RotateCcw, Trash2Icon } from 'lucide-react';

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '../../../../shared/components/ui/form';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '../../../../shared/components/ui/collapsible';
import { Button } from '../../../../shared/components/ui/button';
import { Input } from '../../../../shared/components/ui/input';
import { useTranslation } from '../../../../core/i18n';
import { cn } from '../../../../shared/utils/cn.utils';
import { VStack, HStack } from '../../../../shared/components/layout';
import { Checkbox } from '../../../../shared/components/ui/checkbox';
import { formatGrams, getGramsValue } from '../../../../shared/utils/amount.utils';
import {
  type ItemDetailFormValues,
  type ItemDetailVM,
} from '../shared';
import {
  useUnitTypes,
  computeGramsFromQuantity,
  GRAMS_SELECTION,
  buildUnitSelectionValue,
  parseUnitSelectionValue,
  parseDecimalInput,
  formatInputValue,
  type UnitOption,
} from '../../../units';
import { RecipeSourceCard } from './RecipeSourceCard';
import { groupSourcesByRecipe } from '../utils/recipeGrouping.utils';
import { QuantityUnitEditor } from '../../shared';

interface ItemDetailFormProps {
  item: ItemDetailVM;
  form: UseFormReturn<ItemDetailFormValues>;
  canReset: boolean;
  isSubmitPending: boolean;
  isRemovePending: boolean;
  confirmDisabled: boolean;
  onNameChange: (value: string) => void;
  onGramsChange: (value: string) => void;
  onToggleBought: (next: boolean) => void;
  onReset: () => void;
  onRemove: () => void;
  onCancel: () => void;
  onConfirm: (values: ItemDetailFormValues) => void;
  availableUnits: UnitOption[];
}

export const gramsUpperBound = 100_000;

export const ItemDetailForm: React.FC<ItemDetailFormProps> = ({
  item,
  form,
  canReset,
  isSubmitPending,
  isRemovePending,
  confirmDisabled,
  onNameChange,
  onGramsChange,
  onToggleBought,
  onReset,
  onRemove,
  onCancel,
  onConfirm,
  availableUnits,
}) => {
  const { t, dateFnsLocale } = useTranslation();
  const { data: unitTypes } = useUnitTypes();

  const watchedName = form.watch('name');
  const watchedBought = form.watch('isBought');
  const selectedUnitValue = form.watch('unitSelection');
  const watchedGrams = form.watch('grams');

  const showUnitSelect = item.id.kind === 'product';
  const unitPlaceholder =
    selectedUnitValue === GRAMS_SELECTION
      ? t('shopping.latest.detail.fields.gramsPlaceholder')
      : '0';
  const amountStep = selectedUnitValue === GRAMS_SELECTION ? 10 : 1;

  const unitOptions = React.useMemo(() => {
    const options = availableUnits.map((unit) => ({
      value: `${unit.unitTypeId}:${unit.gramsPerUnit}`,
      unitTypeId: unit.unitTypeId,
      gramsPerUnit: unit.gramsPerUnit,
    }));

    if (
      selectedUnitValue &&
      selectedUnitValue !== GRAMS_SELECTION &&
      !options.some((option) => option.value === selectedUnitValue)
    ) {
      const parsed = parseUnitSelectionValue(selectedUnitValue);
      if (parsed.unitTypeId) {
        options.push({
          value: `${parsed.unitTypeId}:${parsed.gramsPerUnit}`,
          unitTypeId: parsed.unitTypeId,
          gramsPerUnit: parsed.gramsPerUnit,
        });
      }
    }

    return options;
  }, [availableUnits, selectedUnitValue]);

  const updateGramsField = React.useCallback(
    (quantityValue: string, unitSelectionOverride?: string) => {
      const gramsValue = computeGramsFromQuantity(
        quantityValue,
        unitSelectionOverride ?? form.getValues('unitSelection'),
      );
      form.setValue('grams', gramsValue, {
        shouldDirty: true,
        shouldValidate: true,
      });
      onGramsChange(gramsValue);
    },
    [form, onGramsChange],
  );

  const headerTitle =
    item.id.kind === 'uncatalogued' ? (watchedName ?? '') : item.name;
  const displayTitle =
    headerTitle.trim().length > 0 ? headerTitle : item.name;

  const [sourcesOpen, setSourcesOpen] = React.useState(true);
  React.useEffect(() => {
    setSourcesOpen(true);
  }, [item.serializedId]);

  const planUnitSelection = React.useMemo(() => {
    if (selectedUnitValue && selectedUnitValue !== GRAMS_SELECTION) {
      return selectedUnitValue;
    }

    const currentUnit = item.raw.amount?.unit;
    if (currentUnit?.unitTypeId) {
      return buildUnitSelectionValue(currentUnit.unitTypeId, currentUnit.gramsPerUnit);
    }

    const firstAvailable = availableUnits[0];
    if (firstAvailable) {
      return buildUnitSelectionValue(firstAvailable.unitTypeId, firstAvailable.gramsPerUnit);
    }

    return GRAMS_SELECTION;
  }, [availableUnits, item.raw.amount, selectedUnitValue]);

  React.useEffect(() => {
    if (!selectedUnitValue || selectedUnitValue.length === 0) {
      form.setValue('unitSelection', planUnitSelection, {
        shouldDirty: false,
        shouldTouch: false,
      });
    }
  }, [form, planUnitSelection, selectedUnitValue]);

  const planRecommendation = React.useMemo(() => {
    if (!item.isPlanBased) {
      return null;
    }

    const totalGrams = item.sources.reduce((total, source) => {
      const grams = getGramsValue(source.raw.amount) ?? 0;
      return total + grams;
    }, 0);

    if (totalGrams <= 0) {
      return null;
    }

    const gramsValue = formatInputValue(totalGrams);
    const { unitTypeId, gramsPerUnit } = parseUnitSelectionValue(planUnitSelection);

    if (unitTypeId) {
      const quantity = totalGrams / gramsPerUnit;
      if (quantity > 0) {
        const formattedQuantity = formatInputValue(quantity);
        const unitType = unitTypes?.find((ut) => ut.id === unitTypeId);
        const unitLabel = unitType?.shortName ?? unitType?.name ?? unitTypeId;
        return {
          label: unitLabel ? `${formattedQuantity} ${unitLabel}` : formattedQuantity,
          quantityValue: formattedQuantity,
          gramsValue,
          unitSelection: planUnitSelection,
        };
      }
    }

    return {
      label: formatGrams(totalGrams),
      quantityValue: gramsValue,
      gramsValue,
      unitSelection: GRAMS_SELECTION,
    };
  }, [item.isPlanBased, item.sources, planUnitSelection, unitTypes]);

  const currentGramsLabel = React.useMemo(() => {
    const parsed = parseDecimalInput(watchedGrams ?? '');
    if (parsed == null || parsed <= 0) {
      return null;
    }
    return formatGrams(parsed);
  }, [watchedGrams]);

  const resetButtonLabel = React.useMemo(() => {
    if (!canReset) {
      return null;
    }
    if (planRecommendation?.label) {
      return t('shopping.latest.detail.amount.resetToAmount', {
        amount: planRecommendation.label,
      });
    }

    return t('shopping.latest.detail.amount.reset');
  }, [canReset, planRecommendation?.label, t]);

  const groupedSources = React.useMemo(
    () => groupSourcesByRecipe(item.sources),
    [item.sources],
  );

  const handleSubmit = form.handleSubmit(onConfirm);

  return (
    <Form {...form}>
      <form className="flex flex-1 flex-col gap-6" onSubmit={handleSubmit}>
        <VStack gap={6}>
          <HStack gap={4} className="w-full items-center">
            <Checkbox
              checked={watchedBought}
              onCheckedChange={(checked: CheckedState) => {
                const next = checked === true;
                form.setValue('isBought', next, {
                  shouldDirty: true,
                  shouldTouch: true,
                  shouldValidate: false,
                });
                onToggleBought(next);
              }}
              disabled={isSubmitPending || isRemovePending}
              loading={isSubmitPending}
              aria-label={
                watchedBought
                  ? t('shopping.latest.item.markAsUnbought', {
                    name: item.name,
                  })
                  : t('shopping.latest.item.markAsBought', {
                    name: item.name,
                  })
              }
            />

            {item.id.kind === 'uncatalogued' ? (
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem className="flex-1 min-w-0">
                    <FormControl>
                      <Input
                        {...field}
                        value={field.value ?? ''}
                        onChange={(event) => {
                          field.onChange(event.target.value);
                          onNameChange(event.target.value);
                        }}
                        disabled={isSubmitPending || isRemovePending}
                        autoFocus
                        className="w-full"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : (
              <span className="flex-1 min-w-0 truncate font-medium text-foreground">
                {displayTitle}
              </span>
            )}

            <Button
              type="button"
              variant="secondary"
              className="shrink-0 hover:text-destructive focus-visible:ring-destructive/30"
              onClick={onRemove}
              disabled={isSubmitPending}
            >
              <Trash2Icon className="h-4 w-4" aria-hidden="true" />
              <span>
                {isRemovePending
                  ? t('shopping.latest.detail.remove.pending')
                  : t('shopping.latest.detail.remove.action')}
              </span>
            </Button>
          </HStack>

          <FormField
            control={form.control}
            name="quantity"
            render={({ field }) => (
              <FormItem className="w-full">
                <FormControl>
                  <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:gap-3">
                    <QuantityUnitEditor
                      quantityValue={field.value ?? ''}
                      onQuantityChange={(next) => {
                        field.onChange(next);
                        updateGramsField(next);
                      }}
                      onQuantityBlur={field.onBlur}
                      unitSelection={selectedUnitValue}
                      onUnitChange={(val) => {
                        form.setValue('unitSelection', val, {
                          shouldDirty: true,
                          shouldValidate: true,
                        });
                        updateGramsField(form.getValues('quantity'), val);
                      }}
                      unitOptions={unitOptions}
                      disabled={isSubmitPending || isRemovePending || !showUnitSelect}
                      step={amountStep}
                      quantityPlaceholder={unitPlaceholder}
                      autoFocus={item.id.kind === 'product'}
                    />
                    {canReset && resetButtonLabel ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={onReset}
                        disabled={isSubmitPending || isRemovePending}
                        className="h-10 shrink-0 gap-2 whitespace-nowrap"
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {isSubmitPending
                            ? t('shopping.latest.detail.amount.resetPending')
                            : resetButtonLabel}
                        </span>
                      </Button>
                    ) : null}
                  </div>
                </FormControl>
                <FormMessage />
                {currentGramsLabel ? (
                  <span className="text-xs text-muted-foreground">
                    {t('shopping.latest.detail.amount.currentInGrams', {
                      amount: currentGramsLabel,
                    })}
                  </span>
                ) : null}
              </FormItem>
            )}
          />

          {item.sources.length > 0 ? (
            <Collapsible open={sourcesOpen} onOpenChange={setSourcesOpen}>
              <CollapsibleTrigger asChild>
                <button
                  type="button"
                  className="flex w-full items-center justify-between px-1 py-2 text-left text-sm font-medium text-foreground transition hover:text-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  aria-expanded={sourcesOpen}
                >
                  <div className="flex items-center gap-2">
                    <ChevronDownIcon
                      className={cn(
                        'h-4 w-4 transition-transform',
                        sourcesOpen ? 'rotate-180' : 'rotate-0',
                      )}
                      aria-hidden="true"
                    />
                    <span>{t('shopping.latest.detail.sources.sectionTitle')}</span>
                  </div>
                </button>
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-2">
                <div className="md:max-h-86 overflow-y-auto overscroll-contain px-1">
                  {groupedSources.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      {t('shopping.latest.detail.sources.empty')}
                    </p>
                  ) : (
                    <div className="grid gap-2 grid-cols-1 md:grid-cols-2">
                      {groupedSources.map((group, idx) => (
                        <RecipeSourceCard
                          key={`${group.recipeName}-${group.dates[0]}-${idx}`}
                          recipeName={group.recipeName}
                          dates={group.dates}
                          totalServings={group.totalServings}
                          totalGrams={group.totalGrams}
                          locale={dateFnsLocale}
                          labels={{
                            servings: t('shopping.latest.detail.sources.servings'),
                            quantity: t('shopping.latest.detail.sources.quantity'),
                          }}
                          imageThumbnail={group.imageThumbnail}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </CollapsibleContent>
            </Collapsible>
          ) : null}
        </VStack>

        <div className="mt-auto flex flex-col gap-3 pt-2 sm:flex-row-reverse sm:justify-end sm:gap-2 sm:pt-0">
          <Button
            type="submit"
            disabled={isSubmitPending || confirmDisabled}
          >
            {isSubmitPending
              ? t('shopping.latest.detail.actions.savePending')
              : t('shopping.latest.detail.actions.save')}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSubmitPending}
          >
            {t('shopping.latest.detail.actions.cancel')}
          </Button>
        </div>
      </form>
    </Form>
  );
};
