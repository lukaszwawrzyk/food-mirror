import React from 'react';
import { useRouterState, useSearch } from '@tanstack/react-router';
import { AlertTriangleIcon } from 'lucide-react';

import { Page, HStack, VStack } from '../../../shared/components/layout';
import { Alert, AlertDescription, AlertTitle } from '../../../shared/components/ui/alert';
import { Button } from '../../../shared/components/ui/button';
import { Spinner } from '../../../shared/components/ui/spinner';
import { useTranslation } from '../../../core/i18n';
import { useAllCategories } from '../../product_categories';
import { useMobileLayout } from '../../../shared/hooks/useMobileLayout';
import { FiltersBar } from './components/FiltersBar';
import { ProductsTable } from './components/ProductsTable';
import { ProductsCardsList } from './components/ProductsCardsList';
import { InfiniteLoader } from '../../../shared/components/feedback/InfiniteLoader';
import { InlineStatus } from '../../../shared/components/feedback/InlineStatus';
import { LoadingOverlay } from '../../../shared/components/feedback/LoadingOverlay';
import { ProductsListHeader } from './components/ProductsListHeader';
import { ProductsListDialogs } from './components/ProductsListDialogs';
import { type ProductsListSearchState } from '../shared/utils/listState.url';
import { asProductsHistoryState } from '../shared/utils/historyState.utils';
import { useProductsSearchState } from './hooks/useProductsSearchState';
import { useProductsSorting } from './hooks/useProductsSorting';
import { useHighlightNewProduct } from './hooks/useHighlightNewProduct';
import { useProductsActions } from './hooks/useProductsActions';
import { useProductsListState } from './hooks/useProductsListState';
import { useProductsListData } from './hooks/useProductsListData';
import { useProductsPageActions } from './hooks/useProductsPageActions';

const CATEGORY_PAGE_SIZE = 200;

export const ProductsPage: React.FC = () => {
  const { t } = useTranslation();
  const isMobileLayout = useMobileLayout();
  const search = useSearch({ from: '/products/' }) as ProductsListSearchState;
  const routerState = useRouterState({
    select: (state) => asProductsHistoryState(state.location.state),
  });

  const {
    queryInput,
    setQueryInput,
    handleQuerySubmit,
    handleQueryClear,
    handleCategoryChange,
    handleIncludeArchivedChange,
    updateSearchState,
  } = useProductsSearchState({ search });

  const { sortingState, handleSortingChange } = useProductsSorting({
    search,
    updateSearchState,
  });

  const { highlightedProductId } = useHighlightNewProduct({
    routerState,
  });

  const categoriesQuery = useAllCategories({ pageSize: CATEGORY_PAGE_SIZE });

  const {
    categoryOptions,
    categoryNameMap,
    deleteTarget,
    restrictTarget,
    handleRequestDelete,
    handleDeleteRestricted,
    handleDeleteDialogClose,
    handleRestrictDialogClose,
  } = useProductsListState({
    categories: categoriesQuery.categories,
  });

  const {
    products,
    isSpinnerVisible,
    isProductsError,
    isProductsFetching,
    isProductsLoading,
    isFetchingNextPage,
    hasNextPage,
    refetchProducts,
    handleLoadMore,
  } = useProductsListData({
    search,
    updateSearchState,
    categoryNameMap,
  });

  const {
    disabledProductIds,
    handleArchiveProduct,
    handleUnarchiveProduct,
    deleteProduct,
    archiveProduct,
  } = useProductsActions({
    onDeleteRestricted: handleDeleteRestricted,
  });

  const {
    handleEditProduct,
    handleCreateProduct,
    handleConfirmDelete,
    handleArchiveFromRestrict,
    deleteDialogText,
    isDeleteProcessing,
    isRestrictArchiving,
  } = useProductsPageActions({
    deleteProduct,
    archiveProduct,
    deleteTarget,
    restrictTarget,
    search,
    onDeleteDialogClose: handleDeleteDialogClose,
    onRestrictDialogClose: handleRestrictDialogClose,
    onDeleteRestricted: handleDeleteRestricted,
  });

  return (
    <Page>
      <ProductsListHeader
        title={t('products.list.header.title')}
        description={t('products.list.header.description')}
        createLabel={t('products.list.header.create')}
        onCreate={handleCreateProduct}
      />

      {isProductsError ? (
        <Alert variant="destructive">
          <AlertTriangleIcon className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>{t('products.list.error.title')}</AlertTitle>
          <AlertDescription>
            <VStack className="sm:hidden" gap={2}>
              <span>{t('products.list.error.description')}</span>
              <Button type="button" variant="outline" size="sm" onClick={() => refetchProducts()}>
                {t('common.retry')}
              </Button>
            </VStack>
            <HStack className="hidden sm:flex" justify="between">
              <span>{t('products.list.error.description')}</span>
              <Button type="button" variant="outline" size="sm" onClick={() => refetchProducts()}>
                {t('common.retry')}
              </Button>
            </HStack>
          </AlertDescription>
        </Alert>
      ) : null}

      <FiltersBar
        query={queryInput}
        onQueryChange={setQueryInput}
        onQuerySubmit={handleQuerySubmit}
        onQueryClear={handleQueryClear}
        categoryOptions={categoryOptions}
        selectedCategoryIds={search.categoryIds}
        onCategoryIdsChange={handleCategoryChange}
        includeArchived={search.includeArchived}
        onIncludeArchivedChange={handleIncludeArchivedChange}
        isCategoriesLoading={categoriesQuery.isPending || categoriesQuery.isFetching}
      />

      <div className="relative">
        <LoadingOverlay show={isSpinnerVisible && !isProductsLoading} showSpinner={false}>
          <Spinner className="h-6 w-6" />
        </LoadingOverlay>

        {isProductsLoading ? (
          <InlineStatus message={t('products.list.states.loading')} />
        ) : isMobileLayout ? (
          <ProductsCardsList
            products={products}
            onEdit={handleEditProduct}
            onArchive={handleArchiveProduct}
            onUnarchive={handleUnarchiveProduct}
            onDelete={handleRequestDelete}
            disabledProductIds={disabledProductIds}
            highlightedProductId={highlightedProductId}
          />
        ) : (
          <ProductsTable
            products={products}
            sorting={sortingState}
            onSortingChange={handleSortingChange}
            onEdit={handleEditProduct}
            onArchive={handleArchiveProduct}
            onUnarchive={handleUnarchiveProduct}
            onDelete={handleRequestDelete}
            disabledProductIds={disabledProductIds}
            isLoading={isProductsLoading}
            isFetching={isProductsFetching}
            highlightedProductId={highlightedProductId}
          />
      )}
      </div>

      <InfiniteLoader
        hasNextPage={hasNextPage}
        isFetchingNextPage={isFetchingNextPage}
        onLoadMore={handleLoadMore}
      />

      <ProductsListDialogs
        deleteTarget={deleteTarget}
        onDeleteOpenChange={(open) => {
          if (!open) {
            handleDeleteDialogClose();
          }
        }}
        onConfirmDelete={handleConfirmDelete}
        isDeleteProcessing={isDeleteProcessing}
        deleteDialogText={deleteDialogText}
        restrictTarget={restrictTarget}
        onRestrictOpenChange={(open) => {
          if (!open) {
            handleRestrictDialogClose();
          }
        }}
        onArchiveFromRestrict={handleArchiveFromRestrict}
        isRestrictArchiving={Boolean(isRestrictArchiving)}
      />
    </Page>
  );
};
