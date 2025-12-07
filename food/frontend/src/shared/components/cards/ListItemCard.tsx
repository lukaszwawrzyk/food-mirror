import * as React from 'react';

import { cn } from '../../utils/cn.utils';
import { focusRingClasses } from '../../utils/interaction.utils';
import { Card } from '../ui/card';

/**
 * ListItemCard is a consistent card wrapper for list items.
 * Simpler than DataCard, appropriate for collections like sessions, search results, etc.
 *
 * Props:
 *   - interactive: Add focus ring and keyboard focus styles (for clickable list items)
 *   - className: Additional CSS classes
 *
 * Examples: Session items, ingredient cards, search result cards, template cards.
 */
export interface ListItemCardProps extends React.HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
}

export const ListItemCard = React.forwardRef<HTMLDivElement, ListItemCardProps>(
  ({ className, interactive = false, children, ...props }, ref) => {
    return (
      <Card
        ref={ref}
        hover={interactive ? 'interactive' : 'none'}
        className={cn('p-4 shadow-sm', interactive && focusRingClasses, className)}
        {...props}
      >
        {children}
      </Card>
    );
  }
);

ListItemCard.displayName = 'ListItemCard';
