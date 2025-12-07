import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '../../utils/cn.utils';
import { Label } from './label';
import { Select, SelectContent, SelectTrigger, SelectValue } from './select';
import { HStack } from '../layout/HStack';

const labeledSelectVariants = cva('', {
  variants: {
    triggerWidth: {
      sm: 'w-[100px]',
      md: 'w-[140px]',
      lg: 'w-[180px]',
      full: 'w-full',
    },
  },
  defaultVariants: {
    triggerWidth: 'md',
  },
});

export interface LabeledSelectProps
  extends React.ComponentPropsWithoutRef<typeof Select>,
    VariantProps<typeof labeledSelectVariants> {
  label: string;
  id?: string;
  triggerClassName?: string;
  children: React.ReactNode;
}

export const LabeledSelect = React.forwardRef<HTMLDivElement, LabeledSelectProps>(
  ({ label, id, triggerWidth, triggerClassName, children, ...selectProps }, ref) => {
    const selectId = React.useId();
    const finalId = id ?? selectId;

    return (
      <HStack ref={ref}>
        <Label htmlFor={finalId} className="shrink-0 text-sm text-muted-foreground">
          {label}:
        </Label>
        <Select {...selectProps}>
          <SelectTrigger
            id={finalId}
            className={cn(labeledSelectVariants({ triggerWidth }), triggerClassName)}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>{children}</SelectContent>
        </Select>
      </HStack>
    );
  }
);

LabeledSelect.displayName = 'LabeledSelect';
