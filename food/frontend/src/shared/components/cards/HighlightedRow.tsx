import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '../../utils/cn.utils';

const highlightedRowVariants = cva('transition-colors', {
  variants: {
    variant: {
      accent: 'bg-accent/20 ring-1 ring-accent/30',
      primary: 'bg-primary/20 ring-1 ring-primary/30',
    },
    intensity: {
      subtle: '',
      medium: '',
      strong: '',
    },
  },
  compoundVariants: [
    {
      variant: 'accent',
      intensity: 'subtle',
      className: 'bg-accent/10 ring-accent/20',
    },
    {
      variant: 'accent',
      intensity: 'medium',
      className: 'bg-accent/20 ring-accent/30',
    },
    {
      variant: 'accent',
      intensity: 'strong',
      className: 'bg-accent/30 ring-accent/40',
    },
    {
      variant: 'primary',
      intensity: 'subtle',
      className: 'bg-primary/10 ring-primary/20',
    },
    {
      variant: 'primary',
      intensity: 'medium',
      className: 'bg-primary/20 ring-primary/30',
    },
    {
      variant: 'primary',
      intensity: 'strong',
      className: 'bg-primary/30 ring-primary/40',
    },
  ],
  defaultVariants: {
    variant: 'accent',
    intensity: 'medium',
  },
});

export interface HighlightedRowProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof highlightedRowVariants> {
  asChild?: boolean;
}

export const HighlightedRow = React.forwardRef<HTMLDivElement, HighlightedRowProps>(
  ({ className, variant, intensity, asChild = false, children, ...props }, ref) => {
    const Comp = asChild ? 'div' : 'div';
    return (
      <Comp
        ref={ref}
        className={cn(highlightedRowVariants({ variant, intensity }), className)}
        {...props}
      >
        {children}
      </Comp>
    );
  }
);

HighlightedRow.displayName = 'HighlightedRow';
