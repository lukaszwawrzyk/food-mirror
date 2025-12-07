import * as React from 'react';
import type { LucideIcon } from 'lucide-react';

import { cn } from '../../utils/cn.utils';
import { VStack } from '../layout';

interface EmptyStateProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: LucideIcon;
  action?: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'default' | 'bordered';
}

/**
 * EmptyState displays a centered message when no data is available.
 * This component standardizes the empty state pattern used in tables
 * and lists throughout the application.
 *
 * Examples: Empty product lists, no search results, empty categories.
 *
 * @param variant - 'default' (centered with padding) or 'bordered' (dashed border box)
 */
export const EmptyState = React.forwardRef<HTMLDivElement, EmptyStateProps>(
  ({ className, title, description, icon: Icon, action, maxWidth = 'xl', variant = 'default', children, ...props }, ref) => {
    const maxWidthClass = {
      sm: 'max-w-sm',
      md: 'max-w-md',
      lg: 'max-w-lg',
      xl: 'max-w-xl',
    }[maxWidth];

    const variantClass = {
      default: '',
      bordered: 'rounded-md border border-dashed p-6',
    }[variant];

    return (
      <div
        ref={ref}
        className={cn(
          'text-center text-sm text-muted-foreground',
          variant === 'default' ? 'py-10' : '',
          variantClass,
          className
        )}
        {...props}
      >
        <VStack className={cn('mx-auto', maxWidthClass)} gap={2}>
          {Icon && (
            <div className="mb-2 flex justify-center">
              <Icon className="h-12 w-12 text-muted-foreground/50" aria-hidden="true" />
            </div>
          )}
          <span className="font-medium text-foreground">{title}</span>
          {description && <span>{description}</span>}
          {children}
          {action && <div className="mt-4">{action}</div>}
        </VStack>
      </div>
    );
  }
);

EmptyState.displayName = 'EmptyState';
