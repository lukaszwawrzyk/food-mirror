import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '../../../../shared/utils/cn.utils';

const plannerTileVariants = cva(
  'rounded-md border p-2 text-sm',
  {
    variants: {
      variant: {
        button: 'border-border/60 bg-background flex min-h-[4rem] items-center justify-center transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        header: 'border-border/60 bg-muted/40 text-center font-medium text-foreground',
        day: 'border-border/60 bg-muted/30 flex items-center font-semibold text-foreground',
        legend: 'border-border bg-background h-3 w-3 rounded-sm',
      },
    },
    defaultVariants: {
      variant: 'button',
    },
  }
);

export interface PlannerTileProps
  extends VariantProps<typeof plannerTileVariants> {
  as?: 'div' | 'button';
}

export type PlannerTileButtonProps = PlannerTileProps & React.ButtonHTMLAttributes<HTMLButtonElement>;
export type PlannerTileDivProps = PlannerTileProps & React.HTMLAttributes<HTMLDivElement>;

export const PlannerTile = React.forwardRef<
  HTMLDivElement | HTMLButtonElement,
  PlannerTileButtonProps | PlannerTileDivProps
>(({ className, variant, as: Component = 'div', ...props }, ref) => {
  return (
    <Component
      ref={ref as any}
      className={cn(plannerTileVariants({ variant }), className)}
      {...(props as any)}
    />
  );
});

PlannerTile.displayName = 'PlannerTile';
