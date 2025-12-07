import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '../../utils/cn.utils';
import { Card, type CardProps } from '../ui/card';

const draggableCardVariants = cva(
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors',
  {
    variants: {
      dragState: {
        idle: 'bg-card',
        hover: 'bg-primary/10',
        active: 'bg-primary/20',
      },
      isDraggable: {
        true: 'cursor-grab active:cursor-grabbing',
        false: '',
      },
    },
    defaultVariants: {
      dragState: 'idle',
      isDraggable: true,
    },
  }
);

export interface DraggableCardProps
  extends Omit<CardProps, 'draggable'>,
    Omit<VariantProps<typeof draggableCardVariants>, 'isDraggable'> {
  draggable?: boolean;
  draggableProps?: React.HTMLAttributes<HTMLDivElement>;
  ariaLabel?: string;
}

export const DraggableCard = React.forwardRef<HTMLDivElement, DraggableCardProps>(
  (
    {
      className,
      dragState,
      draggable = true,
      draggableProps,
      ariaLabel,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <Card
        ref={ref}
        role="group"
        tabIndex={0}
        aria-label={ariaLabel}
        className={cn(draggableCardVariants({ dragState, isDraggable: draggable }), className)}
        {...draggableProps}
        {...props}
      >
        {children}
      </Card>
    );
  }
);

DraggableCard.displayName = 'DraggableCard';
