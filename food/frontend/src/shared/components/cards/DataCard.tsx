import * as React from 'react';

import { cn } from '../../utils/cn.utils';
import { Card, CardContent } from '../ui/card';
import { Spinner } from '../ui/spinner';
import { HStack } from '../layout';

const DataCard = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => {
    return <Card ref={ref} className={className} {...props} />;
  }
);
DataCard.displayName = 'DataCard';

export interface DataCardHeaderProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: React.ReactNode;
  caption?: React.ReactNode;
  loading?: boolean;
  action?: React.ReactNode;
}

const DataCardHeader = React.forwardRef<HTMLDivElement, DataCardHeaderProps>(
  ({ className, title, caption, loading, action, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'border-b border-border/70 px-4 py-3',
          className
        )}
        {...props}
      >
        {children || (
          <HStack justify="between" className="w-full">
            <div className="flex flex-col gap-1 min-w-0 flex-1">
              {title && (
                <h2 className="text-base font-semibold text-foreground">{title}</h2>
              )}
              {caption && (
                <p className="text-xs text-muted-foreground">{caption}</p>
              )}
            </div>
            <HStack className="inline-flex shrink-0">
              {loading && <Spinner className="h-4 w-4" />}
              {action}
            </HStack>
          </HStack>
        )}
      </div>
    );
  }
);
DataCardHeader.displayName = 'DataCardHeader';

const DataCardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => {
    return <CardContent ref={ref} className={cn('p-0 md:p-0', className)} {...props} />;
  }
);
DataCardContent.displayName = 'DataCardContent';

export { DataCard, DataCardHeader, DataCardContent };
