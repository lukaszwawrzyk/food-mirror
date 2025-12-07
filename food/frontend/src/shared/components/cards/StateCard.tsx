import * as React from 'react';

import { Card } from '../ui/card';
import { VStack } from '../layout';

export interface StateCardProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
}

export const StateCard = React.forwardRef<HTMLDivElement, StateCardProps>(
  ({ title, description, icon, actions, children, className, ...props }, ref) => {
    return (
      <Card ref={ref} padding="none" className={className} {...props}>
        <VStack align="center" justify="center" gap={4} className="min-h-[200px] p-6 text-center">
          {icon && <div>{icon}</div>}
          <VStack gap={2} align="center">
            <h3 className="text-xl font-semibold leading-none tracking-tight">{title}</h3>
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
          </VStack>
          {children}
          {actions && <div className="mt-2">{actions}</div>}
        </VStack>
      </Card>
    );
  }
);

StateCard.displayName = 'StateCard';
