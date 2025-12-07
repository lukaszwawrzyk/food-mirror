import * as React from 'react';

import { Stack, type StackProps } from './Stack';

export type VStackProps = Omit<StackProps, 'direction'>;

/**
 * VStack is a specialized Stack component for vertical layouts.
 * It defaults to gap-4 (16px) spacing, which is the standard for content sections.
 *
 * Available gaps:
 * - gap={0}: No spacing (0px) - override default spacing
 * - gap={2}: Compact spacing (8px) - icons, badges, tight lists
 * - gap={4}: Default spacing (16px) - content sections, cards (default, can be omitted)
 * - gap={6}: Spacious spacing (24px) - forms, major page divisions
 *
 * @example
 * // Default gap-4
 * <VStack>
 *   <Card>...</Card>
 *   <Card>...</Card>
 * </VStack>
 *
 * @example
 * // No spacing (override default)
 * <VStack gap={0}>
 *   <div>Item 1</div>
 *   <div>Item 2</div>
 * </VStack>
 *
 * @example
 * // Compact gap-2
 * <VStack gap={2}>
 *   <div>Item 1</div>
 *   <div>Item 2</div>
 * </VStack>
 */
export const VStack = React.forwardRef<HTMLDivElement, VStackProps>(
  ({ gap = 4, ...props }, ref) => {
    return <Stack ref={ref} direction="vertical" gap={gap} {...props} />;
  }
);

VStack.displayName = 'VStack';
