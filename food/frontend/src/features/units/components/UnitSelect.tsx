import React from 'react';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '../../../shared/components/ui/select';
import { useTranslation } from '../../../core/i18n';
import { GRAMS_SELECTION } from '../utils/unitSelection.utils';
import { useUnitTypes } from '../hooks/useUnitTypes';

export interface UnitSelectOption {
    /** Composite value: "unitTypeId:gramsPerUnit" or "grams" */
    value: string;
    unitTypeId: string;
    gramsPerUnit: number;
}

export interface UnitSelectProps {
    /** Current selected value (composite string) */
    value: string;
    /** Available unit options */
    options: UnitSelectOption[];
    /** Called when selection changes */
    onChange: (value: string) => void;
    /** Whether the select is disabled */
    disabled?: boolean;
    /** Optional aria-label for accessibility */
    ariaLabel?: string;
}

/**
 * Compact unit selector dropdown for read-only unit conversion.
 * Used in cooking view to allow users to change the display unit per ingredient.
 */
export const UnitSelect: React.FC<UnitSelectProps> = ({
    value,
    options,
    onChange,
    disabled = false,
    ariaLabel,
}) => {
    const { t } = useTranslation();
    const { data: unitTypes } = useUnitTypes();

    const getUnitName = (unitTypeId: string): string => {
        const type = unitTypes?.find((ut) => ut.id === unitTypeId);
        return type?.shortName ?? type?.name ?? unitTypeId;
    };

    return (
        <Select value={value} onValueChange={onChange} disabled={disabled}>
            <SelectTrigger
                className="h-7 w-auto min-w-[4.5rem] px-2 text-xs gap-1"
                aria-label={ariaLabel}
            >
                <SelectValue />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value={GRAMS_SELECTION}>
                    {t('shopping.latest.detail.fields.gramUnitLabel')}
                </SelectItem>
                {options.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                        <span className="flex items-center gap-1.5 whitespace-nowrap">
                            <span>{getUnitName(option.unitTypeId)}</span>
                            <span className="text-muted-foreground">
                                ({option.gramsPerUnit}g)
                            </span>
                        </span>
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
};
