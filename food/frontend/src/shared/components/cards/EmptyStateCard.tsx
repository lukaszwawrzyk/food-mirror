import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '../../utils/cn.utils';
import { Card, CardProps } from '../ui/card';
import { VStack } from '../layout/VStack';

const emptyStateCardVariants = cva('', {
  variants: {
    padding: {
      default: '',
      comfortable: 'p-6',
      spacious: 'p-8',
    },
  },
  defaultVariants: {
    padding: 'comfortable',
  },
});

export interface EmptyStateCardProps
  extends Omit<CardProps, 'padding'>,
    VariantProps<typeof emptyStateCardVariants> {
  align?: 'start' | 'center' | 'end';
  justify?: 'start' | 'center' | 'end';
}

export const EmptyStateCard = React.forwardRef<HTMLDivElement, EmptyStateCardProps>(
  (
    {
      className,
      padding,
      align = 'center',
      justify = 'center',
      variant = 'dashed',
      children,
      ...props
    },
    ref
  ) => {
    return (
      <Card
        ref={ref}
        variant={variant}
        padding="none"
        className={cn(emptyStateCardVariants({ padding }), className)}
        {...props}
      >
        <VStack align={align} justify={justify} className="min-h-[200px]">
          {children}
        </VStack>
      </Card>
    );
  }
);

EmptyStateCard.displayName = 'EmptyStateCard';
