import * as React from 'react';

import { Stack, type StackProps } from './Stack';

export type ChipGroupProps = Omit<StackProps, 'direction'>;

/**
 * ChipGroup is a specialized Stack component for displaying collections of
 * badges, buttons, or filter chips. It defaults to horizontal direction with
 * gap-2 spacing and wrapping enabled, which matches the common pattern used
 * throughout the application for action groups and filter collections.
 */
export const ChipGroup = React.forwardRef<HTMLDivElement, ChipGroupProps>(
  ({ gap = 2, wrap = true, align = 'center', ...props }, ref) => {
    return <Stack ref={ref} direction="horizontal" gap={gap} wrap={wrap} align={align} {...props} />;
  }
);

ChipGroup.displayName = 'ChipGroup';
