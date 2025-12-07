import React from 'react';

import { Page, VStack } from '../../../shared/components/layout';
import { Alert, AlertDescription, AlertTitle } from '../../../shared/components/ui/alert';
import { Spinner } from '../../../shared/components/ui/spinner';
import { useTranslation } from '../../../core/i18n';
import { useCategoriesInfinite } from './services/categories.queries';
import { useDebouncedSearch } from './hooks/useDebouncedSearch';
import { useCategoriesListState } from './hooks/useCategoriesListState';
import { useCategoriesActions } from './hooks/useCategoriesActions';
import { AddCategoryRow } from './components/AddCategoryRow';
import { CategoriesTable } from './components/CategoriesTable';
import { CategoryDeleteDialog } from './components/CategoryDeleteDialog';
import { CategoriesPageHeader } from './components/CategoriesPageHeader';
import { InfiniteLoader } from '../../../shared/components/feedback/InfiniteLoader';
import { InlineStatus } from '../../../shared/components/feedback/InlineStatus';
import { LoadingOverlay } from '../../../shared/components/feedback/LoadingOverlay';
import type { ProductCategoryView } from '../../../api/gen/types.gen';
import { useStorageLocations } from '../../storage_locations/list/services/locations.queries';

const DEFAULT_PAGE_SIZE = 50;

export const CategoriesPage: React.FC = () => {
  const { t } = useTranslation();

  // Search state management
  const { searchInput, debouncedQuery, handleSearchChange, handleSearchSubmit, handleSearchClear } =
    useDebouncedSearch();

  // Query setup
  const categoriesQueryParams = React.useMemo(
    () => ({
      pageSize: DEFAULT_PAGE_SIZE,
      query: debouncedQuery || null,
    }),
    [debouncedQuery],
  );

  const categoriesQuery = useCategoriesInfinite(categoriesQueryParams);
  const {
    data: categoriesData,
    fetchNextPage,
    hasNextPage,
    isError: isCategoriesError,
    isFetching,
    isFetchingNextPage,
    isLoading: isCategoriesLoading,
  } = categoriesQuery;

  const categories = React.useMemo<ProductCategoryView[]>(() => {
    const pages = categoriesData?.pages ?? [];
    return pages.flatMap((page) => page.items);
  }, [categoriesData]);

  // Storage locations query
  const storageLocationsQuery = useStorageLocations();
  const storageLocations = React.useMemo(() => storageLocationsQuery.data ?? [], [storageLocationsQuery.data]);

  // List state management
  const listState = useCategoriesListState(categories);

  // Spinner visibility management
  const { setSpinnerVisible } = listState;

  React.useEffect(() => {
    if (isFetching) {
      const timer = setTimeout(() => {
        setSpinnerVisible(true);
      }, 500);

      return () => clearTimeout(timer);
    } else {
      setSpinnerVisible(false);
    }
  }, [isFetching, setSpinnerVisible]);

  // Actions setup
  const actions = useCategoriesActions({
    onDeleteDialogOpen: (category, productCount) => {
      listState.setDeleteDialog({ category, productCount });
    },
    onDeleteStart: (id) => {
      listState.setPendingDeleteId(id);
    },
    onDeleteEnd: (id) => {
      listState.setPendingDeleteId((current) => (current === id ? null : current));
      listState.setDeleteDialog(null);
    },
    onAddPendingRename: listState.addPendingRename,
    onRemovePendingRename: listState.removePendingRename,
  });

  const handleDeleteCategory = React.useCallback(async () => {
    const target = listState.deleteDialog?.category;
    if (!target) {
      return;
    }
    await actions.handleDeleteCategory(target);
  }, [listState.deleteDialog?.category, actions]);

  const handleLoadMore = React.useCallback(() => {
    if (isFetchingNextPage || !hasNextPage) {
      return;
    }
    void fetchNextPage();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  return (
    <Page>
      <CategoriesPageHeader
        searchValue={searchInput}
        onSearchChange={handleSearchChange}
        onSearchSubmit={handleSearchSubmit}
        onSearchClear={handleSearchClear}
      />

      {isCategoriesError ? (
        <Alert variant="destructive">
          <AlertTitle>{t('productCategories.listError.title')}</AlertTitle>
          <AlertDescription>{t('productCategories.listError.description')}</AlertDescription>
        </Alert>
      ) : null}

      <VStack>
        <AddCategoryRow
          nameIndex={listState.nameIndex}
          isCreating={actions.isCreating}
          onCreate={actions.handleCreateCategory}
        />

        <div className="relative">
          <LoadingOverlay show={listState.isSpinnerVisible && !isCategoriesLoading} showSpinner={false}>
            <Spinner className="h-6 w-6" />
          </LoadingOverlay>

          {isCategoriesLoading ? (
            <InlineStatus message={t('productCategories.list.states.loading')} />
          ) : (
            <CategoriesTable
              categories={categories}
              storageLocations={storageLocations}
              isLoading={isCategoriesLoading}
              isFetching={isFetching}
              nameIndex={listState.nameIndex}
              pendingRenameIds={listState.pendingRenameSet}
              onRename={actions.handleRenameCategory}
              onUpdateStorageLocation={actions.handleUpdateStorageLocation}
              onDelete={(category) => {
                void actions.handleRequestDelete({ id: category.id, name: category.name });
              }}
            />
          )}
        </div>

        <InfiniteLoader
          hasNextPage={hasNextPage}
          isFetchingNextPage={isFetchingNextPage}
          onLoadMore={handleLoadMore}
          loadingKey="productCategories.list.loader.loading"
          loadMoreKey="productCategories.list.loader.loadMore"
        />
      </VStack>

      {listState.deleteDialog ? (
        <CategoryDeleteDialog
          open={listState.isDeleteDialogOpen}
          onOpenChange={(open) => {
            if (!open) {
              listState.setDeleteDialog(null);
            }
          }}
          categoryName={listState.deleteDialog.category.name}
          productCount={listState.deleteDialog.productCount}
          onConfirm={handleDeleteCategory}
          isProcessing={
            listState.pendingDeleteId === listState.deleteDialog.category.id &&
            listState.pendingDeleteId !== null
          }
        />
      ) : null}
    </Page>
  );
};
