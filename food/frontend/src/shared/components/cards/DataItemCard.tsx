import * as React from 'react';

import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { VStack } from '../layout/VStack';

export interface DataItemCardProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'content'> {
  title: string;
  subtitle?: string;
  content?: React.ReactNode;
  actions?: React.ReactNode;
}

export const DataItemCard = React.forwardRef<HTMLDivElement, DataItemCardProps>(
  ({ title, subtitle, content, actions, className, ...props }, ref) => {
    return (
      <Card ref={ref} className={className} {...props}>
        <CardHeader className="flex flex-row items-start justify-between space-y-0">
          <VStack gap={2}>
            <CardTitle className="text-lg font-semibold text-foreground">{title}</CardTitle>
            {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
          </VStack>
          {actions && <div>{actions}</div>}
        </CardHeader>
        {content && (
          <CardContent>
            <div className="text-sm text-muted-foreground">{content}</div>
          </CardContent>
        )}
      </Card>
    );
  }
);

DataItemCard.displayName = 'DataItemCard';
