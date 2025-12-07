import React from 'react';

import { cn } from '../../../../shared/utils/cn.utils';
import { HStack } from '../../../../shared/components/layout';

interface SlotProgressBarProps {
  plannedDays: number;
  totalDays: number;
  labelFormat?: (planned: number, total: number) => string;
  className?: string;
}

export const SlotProgressBar: React.FC<SlotProgressBarProps> = ({
  plannedDays,
  totalDays,
  labelFormat,
  className,
}) => {
  const clampedTotal = totalDays > 0 ? totalDays : 1;
  const progress = Math.min(1, Math.max(0, plannedDays / clampedTotal));
  const label = labelFormat ? labelFormat(plannedDays, clampedTotal) : `${plannedDays}/${clampedTotal}`;

  return (
    <HStack className={cn('mt-2 text-xs text-muted-foreground', className)}>
      <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-primary/80 transition-all"
          style={{ width: `${progress * 100}%` }}
          aria-hidden="true"
        />
      </div>
      <span className="whitespace-nowrap font-medium text-foreground/80">{label}</span>
    </HStack>
  );
};
