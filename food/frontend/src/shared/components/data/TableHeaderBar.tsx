import * as React from 'react';

import { cn } from '../../utils/cn.utils';
import { Spinner } from '../ui/spinner';
import { HStack } from '../layout';

interface TableHeaderBarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: React.ReactNode;
  count?: number | string;
  loading?: boolean;
  action?: React.ReactNode;
}

/**
 * TableHeaderBar is a header component designed for use inside tables or data cards.
 * It displays a title, optional count/caption, loading indicator, and action slot.
 * This component standardizes the header bar pattern used across ProductsTable,
 * CategoriesTable, and other data display components.
 */
export const TableHeaderBar = React.forwardRef<HTMLDivElement, TableHeaderBarProps>(
  ({ className, title, count, loading, action, children, ...props }, ref) => {
    return (
      <HStack
        ref={ref}
        justify="between"
        className={cn(
          'border-b border-border/70 px-4 py-3 text-sm text-muted-foreground',
          className
        )}
        {...props}
      >
        {children || (
          <>
            <HStack className="inline-flex">
              <span>{title}</span>
              {count !== undefined && <span className="text-xs">({count})</span>}
            </HStack>
            <HStack className="inline-flex">
              {loading && <Spinner className="h-4 w-4" />}
              {action}
            </HStack>
          </>
        )}
      </HStack>
    );
  }
);

TableHeaderBar.displayName = 'TableHeaderBar';
