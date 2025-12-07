import * as React from 'react';

import { cn } from '../../utils/cn.utils';
import { HStack } from '../layout';
import { Card } from '../ui/card';
import { Spinner } from '../ui/spinner';

interface LoadingOverlayProps extends React.HTMLAttributes<HTMLDivElement> {
  show: boolean;
  blur?: boolean;
  message?: string;
  showSpinner?: boolean;
}

/**
 * LoadingOverlay displays a semi-transparent overlay with optional blur effect
 * over its parent container. Used during background fetches or async operations
 * to indicate loading state without blocking the view entirely.
 *
 * The parent container should have `position: relative` for proper positioning.
 */
export const LoadingOverlay = React.forwardRef<HTMLDivElement, LoadingOverlayProps>(
  ({ className, show, blur = false, message, showSpinner = true, children, ...props }, ref) => {
    if (!show) {
      return null;
    }

    return (
      <div
        ref={ref}
        className={cn(
          'absolute inset-0 z-10 flex items-center justify-center bg-background/50',
          blur && 'backdrop-blur-sm',
          className
        )}
        {...props}
      >
        {children || (
          <Card shadow="lg" className="px-4 py-3">
            <HStack gap={4}>
              {showSpinner && <Spinner className="h-5 w-5" />}
              {message && <span className="text-sm text-muted-foreground">{message}</span>}
            </HStack>
          </Card>
        )}
      </div>
    );
  }
);

LoadingOverlay.displayName = 'LoadingOverlay';
