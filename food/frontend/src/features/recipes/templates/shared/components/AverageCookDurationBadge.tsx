import React from 'react';
import { ClockIcon } from 'lucide-react';

import { Badge } from '../../../../../shared/components/ui/badge';
import { cn } from '../../../../../shared/utils/cn.utils';

export const formatAverageCookDuration = (durationSeconds?: number | null): string | null => {
  if (durationSeconds == null || Number.isNaN(durationSeconds)) {
    return null;
  }

  const minutes = Math.round(durationSeconds / 60);
  if (minutes <= 0) {
    return null;
  }

  return `${minutes} min`;
};

interface AverageCookDurationBadgeProps {
  durationSeconds?: number | null;
  className?: string;
}

export const AverageCookDurationBadge: React.FC<AverageCookDurationBadgeProps> = ({
  durationSeconds,
  className,
}) => {
  const label = formatAverageCookDuration(durationSeconds);
  if (!label) {
    return null;
  }

  return (
    <Badge
      variant="secondary"
      className={cn(
        'flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-muted text-foreground/80 border border-border/60',
        'min-w-[72px] justify-center whitespace-nowrap',
        'shadow-sm',
        className,
      )}
      aria-label={label}
      title={label}
    >
      <ClockIcon className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
      <span>{label}</span>
    </Badge>
  );
};

