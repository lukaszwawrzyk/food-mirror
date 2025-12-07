import * as React from 'react';
import type { LucideIcon } from 'lucide-react';

import { cn } from '../../utils/cn.utils';
import { Spinner } from '../ui/spinner';
import { HStack } from '../layout';

interface InlineStatusProps extends React.HTMLAttributes<HTMLDivElement> {
  loading?: boolean;
  message?: React.ReactNode;
  icon?: LucideIcon;
}

/**
 * InlineStatus displays a simple inline status indicator with an optional
 * spinner or icon and a message. This component standardizes the pattern
 * used throughout the application for inline loading and status messages.
 *
 * Examples: Loading products, fetching data, processing requests.
 */
export const InlineStatus = React.forwardRef<HTMLDivElement, InlineStatusProps>(
  ({ className, loading = true, message, icon: Icon, children, ...props }, ref) => {
    return (
      <HStack
        ref={ref}
        className={cn('text-sm text-muted-foreground', className)}
        {...props}
      >
        {loading && <Spinner className="h-4 w-4" aria-hidden="true" />}
        {!loading && Icon && <Icon className="h-4 w-4" aria-hidden="true" />}
        {children || message}
      </HStack>
    );
  }
);

InlineStatus.displayName = 'InlineStatus';
