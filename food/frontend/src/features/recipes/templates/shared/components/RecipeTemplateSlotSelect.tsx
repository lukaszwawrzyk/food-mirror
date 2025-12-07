import React from 'react';

import type { MealSlot } from '../../../../../api/gen/types.gen';
import { Label } from '../../../../../shared/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../../../shared/components/ui/select';
import { VStack } from '../../../../../shared/components/layout';

interface RecipeTemplateSlotSelectProps {
  slots: MealSlot[];
  value: string | null;
  onChange: (slotId: string | null) => void;
  label: string;
  placeholder: string;
  anyOptionLabel: string;
  disabled?: boolean;
}

export const RecipeTemplateSlotSelect: React.FC<RecipeTemplateSlotSelectProps> = ({
  slots,
  value,
  onChange,
  label,
  placeholder,
  anyOptionLabel,
  disabled = false,
}) => {
  const selectId = React.useId();

  return (
    <VStack gap={2}>
      <Label htmlFor={selectId} className="text-sm font-medium text-muted-foreground">
        {label}
      </Label>
      <Select
        value={value ?? 'all'}
        onValueChange={(next) => {
          if (next === 'all') {
            onChange(null);
          } else {
            onChange(next);
          }
        }}
        disabled={disabled}
      >
        <SelectTrigger id={selectId} className="w-full justify-between">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{anyOptionLabel}</SelectItem>
          {slots.map((slot) => (
            <SelectItem key={slot.id} value={slot.id}>
              {slot.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </VStack>
  );
};
