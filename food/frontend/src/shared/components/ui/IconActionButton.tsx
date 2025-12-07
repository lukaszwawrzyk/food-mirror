import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '../../utils/cn.utils';
import { Button } from './button';
import { type ButtonVariantProps } from './button-variants';

const iconActionButtonVariants = cva('', {
  variants: {
    iconSize: {
      sm: 'h-4 w-4',
      md: 'h-6 w-6',
      lg: 'h-8 w-8',
      xl: 'h-10 w-10',
    },
  },
  defaultVariants: {
    iconSize: 'lg',
  },
});

export interface IconActionButtonProps
  extends Omit<React.ComponentProps<'button'>, 'size'>,
    Omit<ButtonVariantProps, 'size'>,
    VariantProps<typeof iconActionButtonVariants> {
  asChild?: boolean;
}

export const IconActionButton = React.forwardRef<HTMLButtonElement, IconActionButtonProps>(
  ({ className, iconSize, variant = 'ghost', ...props }, ref) => {
    return (
      <Button
        ref={ref}
        variant={variant}
        size="icon"
        className={cn(iconActionButtonVariants({ iconSize }), className)}
        {...props}
      />
    );
  }
);

IconActionButton.displayName = 'IconActionButton';
