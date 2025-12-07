import * as React from 'react';

import { VStack } from '../layout';
import { FormItem, FormLabel } from '../ui/form';

interface FormToggleCardProps {
  label: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * FormToggleCard is a styled container for toggle controls (like checkboxes or switches)
 * with a label and optional description. It provides a consistent card-like appearance
 * with horizontal layout, commonly used in auth forms and settings pages.
 *
 * This component should be used inside a FormField render function and wraps the
 * FormControl component containing the toggle control.
 *
 * Example usage:
 * ```tsx
 * <FormField
 *   control={form.control}
 *   name="remember"
 *   render={({ field }) => (
 *     <FormToggleCard
 *       label={t('auth.login.rememberLabel')}
 *       description={t('auth.login.rememberDescription')}
 *     >
 *       <FormControl>
 *         <Checkbox checked={field.value} onCheckedChange={field.onChange} />
 *       </FormControl>
 *     </FormToggleCard>
 *   )}
 * />
 * ```
 */
export const FormToggleCard: React.FC<FormToggleCardProps> = ({ label, description, children }) => {
  return (
    <FormItem className="flex flex-row items-center justify-between space-y-0 rounded-lg border border-border bg-muted px-4 py-3">
      <VStack gap={2}>
        <FormLabel className="text-sm font-medium">{label}</FormLabel>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </VStack>
      {children}
    </FormItem>
  );
};
