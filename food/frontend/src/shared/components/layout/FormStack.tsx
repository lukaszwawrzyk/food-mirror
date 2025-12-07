import * as React from 'react';

import { Stack, type StackProps } from './Stack';

export type FormStackProps = Omit<StackProps, 'direction'>;

/**
 * FormStack is a specialized Stack component for form layouts.
 * It defaults to vertical direction with gap-6 spacing, which is the standard
 * spacing used in auth forms and other form layouts throughout the application.
 */
export const FormStack = React.forwardRef<HTMLDivElement, FormStackProps>(
  ({ gap = 6, ...props }, ref) => {
    return <Stack ref={ref} direction="vertical" gap={gap} {...props} />;
  }
);

FormStack.displayName = 'FormStack';
