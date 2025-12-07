import React from 'react';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../../../shared/components/ui/select';
import { Label } from '../../../../../shared/components/ui/label';
import { VStack } from '../../../../../shared/components/layout';

interface SortControlProps {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}

export const SortControl: React.FC<SortControlProps> = ({ label, value, options, onChange }) => {
  const selectId = React.useId();

  return (
    <VStack gap={2}>
      <Label htmlFor={selectId} className="text-sm font-medium text-muted-foreground">
        {label}
      </Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={selectId} className="w-full justify-between">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </VStack>
  );
};
