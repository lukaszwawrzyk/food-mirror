import React from 'react';
import { cn } from '../../utils/cn.utils';

interface PopoverSectionProps {
  children: React.ReactNode;
  position?: 'top' | 'bottom';
  className?: string;
}

export const PopoverSection: React.FC<PopoverSectionProps> = ({
  children,
  position = 'bottom',
  className,
}) => {
  return (
    <div
      className={cn(
        'p-2',
        {
          'border-t border-border': position === 'bottom',
          'border-b border-border': position === 'top',
        },
        className,
      )}
    >
      {children}
    </div>
  );
};
