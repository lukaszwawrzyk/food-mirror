import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '../../../shared/utils/cn.utils';

const nutrientDisplayVariants = cva('tabular-nums', {
  variants: {
    align: {
      left: 'text-left',
      right: 'text-right',
      center: 'text-center',
    },
    size: {
      sm: 'text-sm',
      base: 'text-base',
    },
    emphasis: {
      default: 'text-muted-foreground',
      strong: 'font-semibold',
    },
  },
  defaultVariants: {
    align: 'right',
    size: 'sm',
    emphasis: 'default',
  },
});

export interface NutrientDisplayProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof nutrientDisplayVariants> {
  value: string | number;
  unit?: string;
}

export const NutrientDisplay = React.forwardRef<HTMLSpanElement, NutrientDisplayProps>(
  ({ className, align, size, emphasis, value, unit, ...props }, ref) => {
    return (
      <span
        ref={ref}
        className={cn(nutrientDisplayVariants({ align, size, emphasis }), className)}
        {...props}
      >
        {value}
        {unit && <span className="ml-0.5">{unit}</span>}
      </span>
    );
  }
);

NutrientDisplay.displayName = 'NutrientDisplay';
