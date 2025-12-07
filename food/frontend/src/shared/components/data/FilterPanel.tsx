import * as React from 'react';

import { Card } from '../ui/card';

export interface FilterPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  asChild?: boolean;
}

/**
 * FilterPanel wraps filter controls in a consistent card container.
 * Used for search inputs, dropdowns, and filter chips.
 *
 * Examples: Recipe template filters, product filters, search panels.
 */
export const FilterPanel = React.forwardRef<HTMLDivElement, FilterPanelProps>(
  ({ className, asChild = false, children, ...props }, ref) => {
    return (
      <Card ref={ref} asChild={asChild} padding="comfortable" className={className} {...props}>
        {children}
      </Card>
    );
  }
);

FilterPanel.displayName = 'FilterPanel';
