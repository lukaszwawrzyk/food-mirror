import React from 'react';
import { Button } from '../../../../shared/components/ui/button';
import { Input } from '../../../../shared/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../../shared/components/ui/select';
import { useTranslation } from '../../../../core/i18n';
import {
  useUnitTypes,
  GRAMS_SELECTION,
  normalizeDecimalInput,
  parseDecimalInput,
} from '../../../units';

interface UnitOption {
  value: string;
  unitTypeId: string;
  gramsPerUnit: number;
}

interface QuantityUnitEditorProps {
  quantityValue: string;
  onQuantityChange: (value: string) => void;
  onQuantityBlur?: () => void;
  unitSelection: string;
  onUnitChange: (value: string) => void;
  unitOptions: UnitOption[];
  disabled?: boolean;
  step?: number;
  quantityPlaceholder?: string;
  autoFocus?: boolean;
  labels?: {
    quantity?: string;
    unit?: string;
  };
}

const DEFAULT_STEP = 10;

export const QuantityUnitEditor: React.FC<QuantityUnitEditorProps> = ({
  quantityValue,
  onQuantityChange,
  onQuantityBlur,
  unitSelection,
  onUnitChange,
  unitOptions,
  disabled = false,
  step = DEFAULT_STEP,
  quantityPlaceholder,
  autoFocus,
  labels,
}) => {
  const { t } = useTranslation();
  const { data: unitTypes } = useUnitTypes();

  const quantityLabel = labels?.quantity ?? t('shopping.latest.add.quantity.label');
  const unitLabel = labels?.unit ?? t('shopping.latest.detail.fields.unitLabel');

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    onQuantityChange(normalizeDecimalInput(event.target.value));
  };

  const adjustValue = (direction: 1 | -1) => {
    if (disabled) return;

    const current = parseDecimalInput(quantityValue) ?? 0;
    const nextValue = current + direction * step;
    if (nextValue <= 0) {
      onQuantityChange('');
      return;
    }

    const normalized = Number(nextValue.toFixed(3));
    onQuantityChange(normalized.toString());
  };

  const renderUnitName = (option: UnitOption) => {
    const type = unitTypes?.find((ut) => ut.id === option.unitTypeId);
    return type?.name ?? option.unitTypeId;
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-3">
      {/* Quantity */}
      <div className="flex flex-col gap-1.5 sm:w-44">
        <label className="text-sm font-medium text-foreground">{quantityLabel}</label>
        <div className="flex items-center rounded-md border border-border bg-secondary transition-all focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => adjustValue(-1)}
            disabled={disabled}
            aria-label={t('shopping.latest.detail.amount.decreaseAria')}
            className="h-10 rounded-r-none border-r border-border hover:bg-accent"
          >
            –
          </Button>
          <Input
            value={quantityValue}
            onChange={handleInputChange}
            onBlur={onQuantityBlur}
            disabled={disabled}
            placeholder={quantityPlaceholder}
            inputMode="decimal"
            autoFocus={autoFocus}
            className="flex-1 border-0 rounded-none text-center focus-visible:ring-0 focus-visible:ring-offset-0 bg-transparent min-w-0"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => adjustValue(1)}
            disabled={disabled}
            aria-label={t('shopping.latest.detail.amount.increaseAria')}
            className="h-10 rounded-l-none border-l border-border hover:bg-accent"
          >
            +
          </Button>
        </div>
      </div>

      {/* Unit */}
      <div className="flex flex-col gap-1.5 sm:w-48">
        <label className="text-sm font-medium text-foreground">{unitLabel}</label>
        <Select
          value={unitSelection}
          onValueChange={onUnitChange}
          disabled={disabled}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={GRAMS_SELECTION}>
              {t('shopping.latest.detail.fields.gramUnitLabel')}
            </SelectItem>
            {unitOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                <span className="flex items-center gap-2 whitespace-nowrap">
                  <span>{renderUnitName(option)}</span>
                  <span className="text-xs text-muted-foreground">
                    ({option.gramsPerUnit} g)
                  </span>
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
};

