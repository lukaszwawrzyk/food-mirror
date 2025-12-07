import React from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { useTranslation } from '../../../../core/i18n';
import {
  createProductFormSchema,
  productFormDefaultValues,
  mapProductToFormValues,
} from '../utils/productForm.utils';
import type { ProductOutput } from '../../../../api/gen/types.gen';
import type { ProductFormValues } from '../utils/productForm.utils';

interface UseProductFormProps {
  initialProduct?: ProductOutput | null;
  _onSubmit?: (values: ProductFormValues) => void;
  _mode?: 'create' | 'edit';
}

export const useProductForm = ({
  initialProduct,
  _onSubmit,
  _mode,
}: UseProductFormProps): UseFormReturn<ProductFormValues> => {
  const { t } = useTranslation();

  const schema = React.useMemo(() => createProductFormSchema(t), [t]);

  // Compute initial values once - if product is available from cache, use it
  const initialValues = React.useMemo(
    () => (initialProduct ? mapProductToFormValues(initialProduct) : productFormDefaultValues),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [], // Only compute once on mount
  );

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(schema),
    defaultValues: initialValues,
    mode: 'onSubmit',
  });

  // Track if we've already reset once to avoid duplicate resets
  const hasResetRef = React.useRef(false);

  // Update form when initial product data changes (e.g., loaded async)
  React.useEffect(() => {
    if (!initialProduct) {
      return;
    }

    // Skip if we've already reset the form
    if (hasResetRef.current) {
      return;
    }
    hasResetRef.current = true;

    form.reset(mapProductToFormValues(initialProduct), {
      keepDirty: false,
      keepErrors: false,
    });
  }, [initialProduct, form]);

  return form;
};
