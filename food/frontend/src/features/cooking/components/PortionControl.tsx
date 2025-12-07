import React from 'react';

import { HStack } from '../../../shared/components/layout';
import { Button } from '../../../shared/components/ui';
import { Input } from '../../../shared/components/ui/input';
import { Label } from '../../../shared/components/ui/label';
import { formatInputValue, normalizeDecimalInput, parseDecimalInput } from '../../units';

interface PortionControlProps {
  value: string;
  onChange: React.Dispatch<React.SetStateAction<string>>;
  onReset: () => void;
  showReset: boolean;
  label: string;
  resetLabel: string;
  decreaseLabel: string;
  increaseLabel: string;
}

export const PortionControl: React.FC<PortionControlProps> = ({
  value,
  onChange,
  onReset,
  showReset,
  label,
  resetLabel,
  decreaseLabel,
  increaseLabel,
}) => {
  const adjustValue = (delta: number) => {
    onChange((current) => {
      const parsed = parseDecimalInput(current) ?? 0;
      const next = Math.max(0.25, parsed + delta);
      return formatInputValue(next);
    });
  };

  return (
    <div className="flex flex-col gap-2">
      <Label className="text-sm font-medium text-foreground">{label}</Label>
      <HStack className="items-center gap-2 flex-wrap">
        <div className="flex h-10 items-center rounded-md border border-border bg-secondary transition-all focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => adjustValue(-0.5)}
            aria-label={decreaseLabel}
            className="h-10 rounded-r-none border-r border-border hover:bg-accent"
          >
            –
          </Button>
          <Input
            value={value}
            onChange={(event) => onChange(normalizeDecimalInput(event.target.value))}
            inputMode="decimal"
            className="h-10 w-24 border-0 bg-transparent text-center text-lg font-semibold focus-visible:ring-0 focus-visible:ring-offset-0"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => adjustValue(0.5)}
            aria-label={increaseLabel}
            className="h-10 rounded-l-none border-l border-border hover:bg-accent"
          >
            +
          </Button>
        </div>

        {showReset ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onReset}
            className="h-10"
          >
            {resetLabel}
          </Button>
        ) : null}
      </HStack>
    </div>
  );
};


