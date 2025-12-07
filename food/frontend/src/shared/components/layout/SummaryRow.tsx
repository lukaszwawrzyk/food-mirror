import * as React from 'react';

import { cn } from '../../utils/cn.utils';
import { Grid } from './Grid';

export interface SummaryRowProps extends React.HTMLAttributes<HTMLDivElement> {
  gridCols: string;
}

export const SummaryRow = React.forwardRef<HTMLDivElement, SummaryRowProps>(
  ({ gridCols, className, children, ...props }, ref) => {
    return (
      <Grid
        ref={ref}
        className={cn('px-4 py-3 border-t bg-muted/30', gridCols, className)}
        {...props}
      >
        {children}
      </Grid>
    );
  }
);

SummaryRow.displayName = 'SummaryRow';

export const SummaryCell = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, children, ...props }, ref) => {
    return (
      <div ref={ref} className={cn('font-semibold', className)} {...props}>
        {children}
      </div>
    );
  }
);

SummaryCell.displayName = 'SummaryCell';

export const SummaryNumericCell = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, children, ...props }, ref) => {
  return (
    <div ref={ref} className={cn('text-right font-semibold tabular-nums', className)} {...props}>
      {children}
    </div>
  );
});

SummaryNumericCell.displayName = 'SummaryNumericCell';
