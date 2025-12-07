import * as React from 'react';

import { Stack, type StackProps } from './Stack';

export type HStackProps = Omit<StackProps, 'direction'>;

/**
 * HStack is a specialized Stack component for horizontal layouts.
 * It defaults to gap-2 (8px) spacing and center alignment, which is ideal for
 * icons with text, badges, inline actions, and other compact horizontal groups.
 *
 * @example
 * // Default: gap-2, align-center
 * <HStack>
 *   <Icon />
 *   <span>Label</span>
 * </HStack>
 *
 * @example
 * // Larger gap for buttons
 * <HStack gap={4}>
 *   <Button>Save</Button>
 *   <Button>Cancel</Button>
 * </HStack>
 */
export const HStack = React.forwardRef<HTMLDivElement, HStackProps>(
  ({ gap = 2, align = 'center', ...props }, ref) => {
    return <Stack ref={ref} direction="horizontal" gap={gap} align={align} {...props} />;
  }
);

HStack.displayName = 'HStack';
