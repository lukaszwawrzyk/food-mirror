import React from 'react';
import { ArrowUpDownIcon } from 'lucide-react';
import type { HeaderContext } from '@tanstack/react-table';

import { Button } from '../ui/button';
import { cn } from '../../utils/cn.utils';

interface SortableHeaderProps<TData, TValue> {
  column: HeaderContext<TData, TValue>['column'];
  label: React.ReactNode;
  align?: 'left' | 'right';
}

export const SortableHeader = React.forwardRef<
  HTMLButtonElement,
  SortableHeaderProps<any, any>
>(({ column, label, align = 'left' }, ref) => {
  const isSorted = column.getIsSorted();
  return (
    <Button
      ref={ref}
      type="button"
      variant="ghost"
      onClick={() => column.toggleSorting(isSorted === 'asc')}
      className={cn(
        'group relative flex h-12 w-full items-center px-4 py-0 text-sm font-semibold text-foreground rounded-none hover:bg-muted/30 focus-visible:ring-0 focus-visible:ring-offset-0',
        align === 'right' ? 'justify-end text-right' : 'justify-start text-left'
      )}
    >
      <span className="truncate pr-6">{label}</span>
      <ArrowUpDownIcon
        aria-hidden="true"
        className={cn(
          'absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-opacity',
          isSorted ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus:opacity-100'
        )}
      />
    </Button>
  );
});

SortableHeader.displayName = 'SortableHeader';
