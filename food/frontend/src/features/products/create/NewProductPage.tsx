import React from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';

import { Page } from '../../../shared/components/layout/Page';
import { PageHeader } from '../../../shared/components/layout/PageHeader';
import { useTranslation } from '../../../core/i18n';
import { createProductApiProductsPostMutation } from '../../../api/gen/@tanstack/react-query.gen';
import type {
  CreateProductApiProductsPostData,
  CreateProductApiProductsPostError,
  CreateProductApiProductsPostResponse,
  ProductCategoryView,
} from '../../../api/gen/types.gen';
import type { Options } from '../../../api/gen/sdk.gen';
import { useApiErrorHandler } from '../../../shared/errors/useApiErrorHandler';
import { ApiError } from '../../../shared/errors/ApiError';
import type { ProductFormValues } from '../form/utils/productForm.utils';
import { ProductForm } from '../form/components/ProductForm';
import { InlineCreateCategoryModal } from '../../product_categories';
import { DuplicateConflictDialog } from '../shared/components/DuplicateConflictDialog';
import { NutritionWarningAlert } from '../shared/components/NutritionWarningAlert';
import { DEFAULT_PRODUCTS_SEARCH, sanitizeProductsSearch } from '../shared/utils/listState.url';
import {
  categoryQueryMatcher,
  computeNutritionWarnings,
  createProductFormSchema,
  extractProductDuplicateConflict,
  mapFormToCreateRequest,
  productFormDefaultValues,
  type ProductDuplicateConflict,
} from '../form/utils/productForm.utils';

export const NewProductPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const schema = React.useMemo(() => createProductFormSchema(t), [t]);
  const form = useForm<ProductFormValues>({
    resolver: zodResolver(schema),
    defaultValues: productFormDefaultValues,
    mode: 'onSubmit',
  });

  const handleApiError = useApiErrorHandler<ProductFormValues>(form);

  const [isCreateCategoryOpen, setCreateCategoryOpen] = React.useState(false);
  const [createdCategory, setCreatedCategory] = React.useState<ProductCategoryView | null>(null);
  const [duplicateConflict, setDuplicateConflict] = React.useState<ProductDuplicateConflict | null>(null);

  const [kcal, protein, fat, carbs] = useWatch({
    control: form.control,
    name: ['kcal', 'protein', 'fat', 'carbs'],
  });

  const nutritionWarnings = React.useMemo(
    () =>
      computeNutritionWarnings({
        kcal: kcal ?? '',
        protein: protein ?? '',
        fat: fat ?? '',
        carbs: carbs ?? '',
      }),
    [carbs, fat, kcal, protein],
  );

  React.useEffect(() => {
    if (!createdCategory) {
      return;
    }

    form.setValue('categoryId', createdCategory.id, {
      shouldDirty: true,
      shouldValidate: true,
    });
  }, [createdCategory, form]);

  const mutation = useMutation<
    CreateProductApiProductsPostResponse,
    CreateProductApiProductsPostError,
    Options<CreateProductApiProductsPostData>
  >({
    ...createProductApiProductsPostMutation({
      meta: { entity: 'products' },
    }),
    onSuccess: async (product) => {
      toast.success(t('products.new.toastCreated'));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['products'] }),
        queryClient.invalidateQueries({ predicate: categoryQueryMatcher }),
      ]);
      await navigate({
        to: '/products',
        search: DEFAULT_PRODUCTS_SEARCH,
        state: (previous) => ({
          ...(typeof previous === 'object' && previous !== null ? previous : {}),
          newId: product.id,
        }),
      });
    },
    onError: (error: unknown) => {
      if (error instanceof ApiError) {
        const conflict = extractProductDuplicateConflict(error);
        if (conflict) {
          setDuplicateConflict(conflict);
          form.setError('name', {
            message: t('products.form.validation.duplicateName'),
          });
          return;
        }
      }

      handleApiError(error);
    },
  });

  const handleSubmit = React.useCallback(
    (values: ProductFormValues) => {
      const body = mapFormToCreateRequest(values);
      mutation.mutate({ body });
    },
    [mutation],
  );

  const handleCancel = React.useCallback(() => {
    void navigate({ to: '/products', search: DEFAULT_PRODUCTS_SEARCH });
  }, [navigate]);

  const handleCreateCategory = React.useCallback(() => {
    setCreateCategoryOpen(true);
  }, []);

  const handleCategoryCreated = React.useCallback(
    (category: ProductCategoryView) => {
      setCreatedCategory(category);
      setCreateCategoryOpen(false);
      toast.success(t('productCategories.toasts.created', { name: category.name }));
      void queryClient.invalidateQueries({ predicate: categoryQueryMatcher });
    },
    [queryClient, t],
  );

  const handleConflictRename = React.useCallback(() => {
    setDuplicateConflict(null);
    form.setFocus('name');
  }, [form]);

  const handleConflictNavigate = React.useCallback(
    (productId: string) => {
      setDuplicateConflict(null);
      void navigate({
        to: '/products',
        search: () =>
          sanitizeProductsSearch(DEFAULT_PRODUCTS_SEARCH),
        state: (previous) => ({
          ...(typeof previous === 'object' && previous !== null ? previous : {}),
          newId: productId,
        }),
      });
    },
    [navigate],
  );

  const pageActions = React.useMemo(() => [
    {
      label: t('common.save'),
      onClick: () => form.handleSubmit(handleSubmit)(),
      variant: 'default' as const,
      disabled: mutation.isPending,
    },
  ], [t, form, handleSubmit, mutation.isPending]);

  return (
    <Page maxWidth="narrow">
      <PageHeader
        title={t('products.new.title')}
        description={t('products.new.subtitle')}
        onBackClick={handleCancel}
        actions={pageActions}
      />

      <NutritionWarningAlert warnings={nutritionWarnings} />

      <ProductForm
        mode="create"
        form={form}
        onSubmit={handleSubmit}
        onCancel={handleCancel}
        onCreateCategory={handleCreateCategory}
        _createdCategory={createdCategory}
        isSubmitting={mutation.isPending}
      />

      <InlineCreateCategoryModal
        isOpen={isCreateCategoryOpen}
        onClose={() => setCreateCategoryOpen(false)}
        onCreated={handleCategoryCreated}
      />

      <DuplicateConflictDialog
        open={duplicateConflict !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDuplicateConflict(null);
          }
        }}
        conflictProductId={duplicateConflict?.productId ?? ''}
        onRename={handleConflictRename}
        onGoToExisting={handleConflictNavigate}
      />
    </Page>
  );
};
