import * as React from 'react';
import { X } from 'lucide-react';

import { cn } from '../../utils/cn.utils';
import { Badge, type BadgeProps } from './badge';
import { Button } from './button';
import { HStack } from '../layout/HStack';

export interface DismissableBadgeProps extends BadgeProps {
  onDismiss: () => void;
  dismissLabel?: string;
}

export const DismissableBadge: React.FC<DismissableBadgeProps> = ({
  onDismiss,
  dismissLabel = 'Remove',
  children,
  className,
  variant = 'secondary',
  ...props
}) => {
  return (
    <Badge variant={variant} className={cn('pr-1', className)} {...props}>
      <HStack>
        <span>{children}</span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onDismiss}
          className="h-6 w-6 text-muted-foreground hover:text-foreground"
          aria-label={dismissLabel}
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </HStack>
    </Badge>
  );
};
