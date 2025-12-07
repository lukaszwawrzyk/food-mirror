import React from 'react';

import { Label } from '../../../../shared/components/ui/label';
import { Switch } from '../../../../shared/components/ui/switch';

interface BoughtToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  label: string;
  id?: string;
}

export const BoughtToggle: React.FC<BoughtToggleProps> = ({
  checked,
  onChange,
  disabled = false,
  label,
  id = 'shopping-item-bought',
}) => {
  return (
    <div className="flex items-center gap-3">
      <Label htmlFor={id} className="text-sm font-medium">
        {label}
      </Label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} disabled={disabled} />
    </div>
  );
};
