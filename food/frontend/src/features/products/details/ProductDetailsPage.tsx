import React from 'react';
import { useParams, useRouterState } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { AlertCircleIcon } from 'lucide-react';

import { Page, VStack, HStack } from '../../../shared/components/layout';
import { Alert, AlertDescription, AlertTitle } from '../../../shared/components/ui/alert';
import { Button } from '../../../shared/components/ui/button';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '../../../shared/components/ui/card';
import { Skeleton } from '../../../shared/components/ui/skeleton';
import { useTranslation } from '../../../core/i18n';
import { ApiError } from '../../../shared/errors/ApiError';
import type { ProductOutput } from '../../../api/gen/types.gen';
import { useCategoryById } from '../../product_categories';
import { getProduct } from '../services/products.api';
import { getProductsOriginState } from '../shared/utils/historyState.utils';
import { ProductDetailsHeader } from './components/ProductDetailsHeader';
import { NutritionWarningAlert } from '../shared/components/NutritionWarningAlert';
import { ProductDetailsDialogs } from './components/ProductDetailsDialogs';
import { useProductForm } from '../form/hooks/useProductForm';
import { useProductUpdateMutation } from '../form/hooks/useProductUpdateMutation';
import type { ProductFormValues } from '../form/utils/productForm.utils';
import { ProductForm } from '../form/components/ProductForm';
import { useProductDetailsState } from './hooks/useProductDetailsState';
import { useProductDetailsActions } from './hooks/useProductDetailsActions';
import { useArchiveProductMutation } from '../list/hooks/useArchiveProductMutation';
import { useDeleteProductMutation } from './hooks/useDeleteProductMutation';

const DetailsSkeleton: React.FC = () => (
  <Page maxWidth="narrow" className="gap-6">
    <header>
      <VStack gap={2}>
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-4 w-1/3" />
      </VStack>
    </header>
    <Card padding="spacious">
      <VStack>
        <Skeleton className="h-5 w-1/4" />
        <VStack gap={2}>
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </VStack>
        <HStack justify="end">
          <Skeleton className="h-10 w-28" />
          <Skeleton className="h-10 w-32" />
        </HStack>
      </VStack>
    </Card>
  </Page>
);

export const ProductDetailsPage: React.FC = () => {
  const { t } = useTranslation();
  const params = useParams({ from: '/products/$productId' });
  const productId = params.productId;

  const routerState = useRouterState({
    select: (state) => getProductsOriginState(state.location.state),
  });

  const originSearch = routerState?.search;

  const productQuery = useQuery<ProductOutput, ApiError>({
    queryKey: ['product', productId],
    queryFn: () => getProduct(productId),
    retry: (failureCount, error) => {
      if (error instanceof ApiError && error.status === 404) {
        return false;
      }
      return failureCount < 2;
    },
  });

  const categoryId = productQuery.data?.categoryId ?? null;

  const categoryQuery = useCategoryById(categoryId, {
    enabled: Boolean(categoryId),
    withCounts: false,
  });

  const categoryLabel = React.useMemo(() => {
    if (!productQuery.data?.categoryId) {
      return t('products.list.table.categoryFallback');
    }

    return categoryQuery.data?.name ?? t('products.list.table.categoryFallback');
  }, [categoryQuery.data?.name, productQuery.data?.categoryId, t]);

  const initialProduct = React.useMemo(
    () =>
      productQuery.data
        ? {
          ...productQuery.data,
          categoryName: categoryLabel,
        }
        : null,
    [categoryLabel, productQuery.data],
  );

  // Initialize form with the custom hook
  const form = useProductForm({
    initialProduct: productQuery.data,
  });

  // Consolidate state management
  const state = useProductDetailsState(form);

  // Use the individual mutations
  const updateMutation = useProductUpdateMutation({
    productId,
    originSearch,
    onDuplicateConflict: (conflict) => state.setDuplicateConflict(conflict),
    form,
  });

  const { archiveMutation, unarchiveMutation } = useArchiveProductMutation({
    productId,
  });

  const deleteMutation = useDeleteProductMutation({
    productId,
  });

  // Consolidate action handlers
  const actions = useProductDetailsActions({
    productId,
    originSearch,
    form,
    archiveMutation,
    deleteMutation,
    setDeleteDialogOpen: state.setDeleteDialogOpen,
    setRestrictDialogOpen: state.setRestrictDialogOpen,
    setCreateCategoryOpen: state.setCreateCategoryOpen,
    setCreatedCategory: state.setCreatedCategory,
    setDuplicateConflict: state.setDuplicateConflict,
  });

  const handleSubmit = React.useCallback(
    (values: ProductFormValues) => {
      updateMutation.mutate(values);
    },
    [updateMutation],
  );

  const handleArchive = React.useCallback(() => {
    archiveMutation.mutate();
  }, [archiveMutation]);

  const handleUnarchive = React.useCallback(() => {
    unarchiveMutation.mutate();
  }, [unarchiveMutation]);

  const handleRequestDelete = React.useCallback(() => {
    state.setDeleteDialogOpen(true);
  }, [state]);

  const isUpdatePending = updateMutation.isPending;
  const isArchivePending = archiveMutation.isPending;
  const isUnarchivePending = unarchiveMutation.isPending;
  const isDeletePending = deleteMutation.isPending;

  if (productQuery.isLoading) {
    return <DetailsSkeleton />;
  }

  if (productQuery.isError) {
    if (productQuery.error instanceof ApiError && productQuery.error.status === 404) {
      return (
        <Page maxWidth="narrow" className="gap-6">
          <Card>
            <CardHeader>
              <CardTitle>{t('products.details.notFound.title')}</CardTitle>
              <CardDescription>{t('products.details.notFound.description')}</CardDescription>
            </CardHeader>
            <CardFooter>
              <Button type="button" onClick={actions.handleCancel}>
                {t('products.details.notFound.back')}
              </Button>
            </CardFooter>
          </Card>
        </Page>
      );
    }

    return (
      <Page maxWidth="narrow" className="gap-6">
        <Alert variant="destructive">
          <AlertCircleIcon className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>{t('products.details.error.title')}</AlertTitle>
          <AlertDescription>
            <HStack gap={4} align="center" justify="between" className="flex-col sm:flex-row">
              <span>{t('products.details.error.description')}</span>
              <Button type="button" variant="outline" size="sm" onClick={() => productQuery.refetch()}>
                {t('products.details.error.retry')}
              </Button>
            </HStack>
          </AlertDescription>
        </Alert>
      </Page>
    );
  }

  const product = productQuery.data;

  if (!product) {
    return null;
  }

  const isArchived = product.isArchived;

  return (
    <Page maxWidth="narrow" className="gap-6">
      <ProductDetailsHeader
        isArchived={isArchived}
        onArchive={handleArchive}
        onUnarchive={handleUnarchive}
        onDelete={handleRequestDelete}
        onSave={() => form.handleSubmit(handleSubmit)()}
        onBackClick={actions.handleCancel}
        isArchivePending={isArchivePending}
        isUnarchivePending={isUnarchivePending}
        isDeletePending={isDeletePending}
        isUpdatePending={isUpdatePending}
      />

      <NutritionWarningAlert warnings={state.nutritionWarnings} />

      <ProductForm
        mode="edit"
        form={form}
        _initialProduct={initialProduct}
        onSubmit={handleSubmit}
        onCancel={actions.handleCancel}
        onCreateCategory={actions.handleCreateCategory}
        _createdCategory={state.createdCategory}
        isSubmitting={isUpdatePending}
      />

      <ProductDetailsDialogs
        isCreateCategoryOpen={state.isCreateCategoryOpen}
        onCreateCategoryClose={() => state.setCreateCategoryOpen(false)}
        onCategoryCreated={actions.handleCategoryCreated}
        duplicateConflict={state.duplicateConflict}
        onDuplicateConflictChange={(open) => {
          if (!open) {
            state.setDuplicateConflict(null);
          }
        }}
        onConflictRename={actions.handleConflictRename}
        onConflictNavigate={actions.handleConflictNavigate}
        isDeleteDialogOpen={state.isDeleteDialogOpen}
        onDeleteDialogChange={(open) => {
          if (!open) {
            state.setDeleteDialogOpen(false);
          }
        }}
        onConfirmDelete={actions.handleConfirmDelete}
        isDeletePending={isDeletePending}
        productName={product.name}
        isRestrictDialogOpen={state.isRestrictDialogOpen}
        onRestrictDialogChange={(open) => {
          if (!open) {
            state.setRestrictDialogOpen(false);
          }
        }}
        onArchiveFromRestrict={actions.handleArchiveFromRestrict}
        isArchivePending={isArchivePending}
      />
    </Page>
  );
};
