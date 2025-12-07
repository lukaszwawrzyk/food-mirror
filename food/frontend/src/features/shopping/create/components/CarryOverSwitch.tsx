import React from 'react';

import { Label } from '../../../../shared/components/ui/label';
import { Switch } from '../../../../shared/components/ui/switch';

interface CarryOverSwitchProps {
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
  label: string;
  description: string;
  disabledDescription: string;
  disabled?: boolean;
}

export const CarryOverSwitch: React.FC<CarryOverSwitchProps> = ({
  checked,
  onCheckedChange,
  label,
  description,
  disabledDescription,
  disabled = false,
}) => {
  const helperText = disabled ? disabledDescription : description;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <Label htmlFor="create-shopping-list-carry-over" className="text-base font-medium">
            {label}
          </Label>
        </div>
        <Switch
          id="create-shopping-list-carry-over"
          checked={checked}
          onCheckedChange={onCheckedChange}
          disabled={disabled}
        />
      </div>
      <p className="text-sm text-muted-foreground">{helperText}</p>
    </div>
  );
};
