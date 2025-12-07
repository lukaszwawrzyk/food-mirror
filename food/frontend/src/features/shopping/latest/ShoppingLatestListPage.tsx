import React from 'react';
import { Outlet, useNavigate, useRouterState } from '@tanstack/react-router';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { WifiOff, RefreshCw } from 'lucide-react';

import type { ShoppingListViewOutput } from '../../../api/gen/types.gen';
import { Page, VStack } from '../../../shared/components/layout';
import { InlineStatus } from '../../../shared/components/feedback/InlineStatus';
import { Alert, AlertDescription, AlertTitle } from '../../../shared/components/ui/alert';
import { useTranslation } from '../../../core/i18n';
import { useApiErrorToast } from '../../../shared/errors/useApiErrorToast';
import { AddItemControl } from '../add/components/AddItemControl';
import { useAddItemOpenState } from '../add/hooks/useAddItemOpenState';
import {
  useShoppingLatestListQuery,
  shoppingLatestListQueryKey,
  useChangeItemBoughtStatusMutation,
  useResetLatestListMutation,
  useDeleteLatestListMutation,
} from '../services/shopping.queries';
import { useShoppingMutationQueue } from '../services/shopping.offline';
import { createShoppingListVM, type ShoppingItemVM } from '../shared';
import { ShoppingHeader } from './components/ShoppingHeader';
import { CategoryGroups } from './components/CategoryGroups';
import { PurchasedSection } from './components/PurchasedSection';
import { ItemRow } from './components/ItemRow';
import { ShoppingEmptyState } from './components/ShoppingEmptyState';
import { ShopSelectorChip, ALPHABETICAL_SORT_VALUE } from './components/ShopSelectorChip';
import { ItemDetailOverlay } from '../item-detail';
import { useOnlineStatus } from '../../../core/offline/onlineManager';
import { useUnitTypes } from '../../units';
import { useShopsQuery } from '../../shops';

type NavigationDirection = 'prev' | 'next';

export const ShoppingLatestListPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const showApiErrorToast = useApiErrorToast();
  const routerState = useRouterState({
    select: (state) => state.location.pathname,
  });
  const isOnline = useOnlineStatus();
  const mutationQueueState = useShoppingMutationQueue();

  const [purchasedOpen, setPurchasedOpen] = React.useState(true);
  const [focusedItemId, setFocusedItemId] = React.useState<string | null>(null);
  const [liveMessage, setLiveMessage] = React.useState<string | null>(null);
  const [selectedShopId, setSelectedShopId] = React.useState<string | undefined>(undefined);

  const addItemState = useAddItemOpenState();

  // Get default shop from shops query
  const { data: shops } = useShopsQuery();
  const effectiveShopId = React.useMemo(() => {
    if (selectedShopId === ALPHABETICAL_SORT_VALUE) return undefined;
    if (selectedShopId) return selectedShopId;
    return shops?.find((s) => s.isDefault)?.id;
  }, [selectedShopId, shops]);

  const shoppingQuery = useShoppingLatestListQuery(effectiveShopId);
  const changeBoughtMutation = useChangeItemBoughtStatusMutation();
  const resetMutation = useResetLatestListMutation();
  const deleteMutation = useDeleteLatestListMutation();
  const { data: unitTypes, isLoading: isLoadingUnitTypes } = useUnitTypes();

  // Fallback to cached data if query errors (e.g., offline after mutation)
  const effectiveData = React.useMemo(() => {
    if (shoppingQuery.data) {
      return shoppingQuery.data;
    }
    // Try to get stale data from cache when query errors
    if (shoppingQuery.isError) {
      const cachedData = queryClient.getQueryData<ShoppingListViewOutput | null | undefined>(
        shoppingLatestListQueryKey,
      );
      return cachedData ?? null;
    }
    return null;
  }, [shoppingQuery.data, shoppingQuery.isError, queryClient]);

  // Don't show "cached data" banner - it's redundant with offline banner
  // User knows they're offline from the main banner
  const isShowingStaleData = false;

  const shoppingList = React.useMemo(() => {
    if (!effectiveData || isLoadingUnitTypes) {
      return null;
    }
    return createShoppingListVM(effectiveData, unitTypes ?? []);
  }, [effectiveData, isLoadingUnitTypes, unitTypes]);

  const { activeGroups, purchasedItems, existingProductIds } = React.useMemo(() => {
    if (!shoppingList) {
      return { activeGroups: [], purchasedItems: [], existingProductIds: new Set<string>() };
    }

    const active = shoppingList.groups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => !item.isBought),
      }))
      .filter((group) => group.items.length > 0);

    const purchased = shoppingList.groups.flatMap((group) =>
      group.items.filter((item) => item.isBought),
    );

    // Collect product IDs from all items (both active and purchased)
    const productIds = new Set<string>();
    for (const group of shoppingList.groups) {
      for (const item of group.items) {
        if (item.id.kind === 'product' && item.id.productId) {
          productIds.add(item.id.productId);
        }
      }
    }

    return { activeGroups: active, purchasedItems: purchased, existingProductIds: productIds };
  }, [shoppingList]);

  const focusableItems = React.useMemo(() => {
    const active = activeGroups.flatMap((group) => group.items);
    if (purchasedOpen) {
      return [...active, ...purchasedItems];
    }
    return active;
  }, [activeGroups, purchasedItems, purchasedOpen]);

  const focusIndexMap = React.useMemo(() => {
    return new Map(focusableItems.map((item, index) => [item.serializedId, index]));
  }, [focusableItems]);

  React.useEffect(() => {
    if (focusableItems.length === 0) {
      setFocusedItemId(null);
      return;
    }

    if (!focusedItemId || !focusIndexMap.has(focusedItemId)) {
      setFocusedItemId(focusableItems[0].serializedId);
    }
  }, [focusableItems, focusIndexMap, focusedItemId]);

  React.useEffect(() => {
    if (!liveMessage) {
      return;
    }
    const timer = window.setTimeout(() => setLiveMessage(null), 2000);
    return () => window.clearTimeout(timer);
  }, [liveMessage]);

  const handleNavigateTo = React.useCallback(
    (direction: NavigationDirection, currentId: string) => {
      const currentIndex = focusIndexMap.get(currentId);
      if (currentIndex == null) {
        return;
      }

      const nextIndex = direction === 'next' ? currentIndex + 1 : currentIndex - 1;
      if (nextIndex < 0 || nextIndex >= focusableItems.length) {
        return;
      }

      setFocusedItemId(focusableItems[nextIndex].serializedId);
    },
    [focusIndexMap, focusableItems],
  );

  const handleToggleBought = React.useCallback(
    (item: ShoppingItemVM, nextValue: boolean) => {
      setLiveMessage(
        nextValue
          ? t('shopping.latest.item.ariaMarkedBought', { name: item.name })
          : t('shopping.latest.item.ariaMarkedUnbought', { name: item.name }),
      );

      // Fire mutation without awaiting - optimistic update provides instant feedback
      changeBoughtMutation.mutate(
        {
          id: item.id.raw,
          isBought: nextValue,
        },
        {
          onError: (error) => {
            showApiErrorToast(error);
          },
        },
      );
    },
    [changeBoughtMutation, showApiErrorToast, t],
  );

  const handleResetList = React.useCallback(() => {
    resetMutation.mutate(undefined, {
      onSuccess: () => {
        toast.success(t('shopping.latest.reset.success'));
      },
      onError: (error) => {
        showApiErrorToast(error);
      },
    });
  }, [resetMutation, showApiErrorToast, t]);

  const handleDeleteList = React.useCallback(() => {
    deleteMutation.mutate(undefined, {
      onSuccess: () => {
        toast.success(t('shopping.latest.delete.success'));
        setPurchasedOpen(false);
      },
      onError: (error) => {
        showApiErrorToast(error);
      },
    });
  }, [deleteMutation, showApiErrorToast, t]);

  const handleNavigateToAddItem = React.useCallback(() => {
    addItemState.setOpen(true);
  }, [addItemState]);

  const handleNavigateToCreate = React.useCallback(() => {
    navigate({ to: '/shopping/new' });
  }, [navigate]);

  const handleOpenDetail = React.useCallback(
    (item: ShoppingItemVM) => {
      void navigate({
        to: '/shopping',
        search: (current) => {
          const currentState =
            current && typeof current === 'object' ? { ...(current as Record<string, unknown>) } : {};
          return {
            ...currentState,
            item: item.serializedId,
          };
        },
      });
    },
    [navigate],
  );

  const handleOpenPlanner = React.useCallback(() => {
    navigate({
      to: '/planner',
      search: {
        from_date: null,
        to_date: null,
      },
    });
  }, [navigate]);

  const queuedItemKeys = React.useMemo(
    () => new Set(mutationQueueState.operations.flatMap((operation) => operation.itemKeys)),
    [mutationQueueState.operations],
  );

  const isCreateOverlayOpen = React.useMemo(
    () => routerState.startsWith('/shopping/new'),
    [routerState],
  );

  // Only show error state if we have no cached data to fall back on
  if (shoppingQuery.isError && !effectiveData) {
    return (
      <>
        <Page>
          <VStack>
            <ShoppingHeader
              dateRange={null}
              hasList={false}
              isResetPending={resetMutation.isPending}
              isDeletePending={deleteMutation.isPending}
              isAddDisabled
              onAdd={handleNavigateToAddItem}
              onReset={handleResetList}
              onDelete={handleDeleteList}
            />
            <AddItemControl disabled open={addItemState.open} onOpenChange={addItemState.setOpen} existingProductIds={existingProductIds} />
            <InlineStatus loading={false} message={t('shopping.latest.state.error')} />
          </VStack>
        </Page>
        <Outlet />
      </>
    );
  }

  if (shoppingQuery.isPending || isLoadingUnitTypes) {
    return (
      <Page>
        <VStack>
          <ShoppingHeader
            dateRange={null}
            hasList={false}
            isResetPending={false}
            isDeletePending={false}
            isAddDisabled
            onAdd={() => { }}
            onReset={() => { }}
            onDelete={() => { }}
          />
          <InlineStatus loading message={t('shopping.latest.state.loading')} />
        </VStack>
      </Page>
    );
  }

  const hasList = Boolean(shoppingList);
  const otherLabel = t('shopping.latest.categories.other');
  const addDisabled = !hasList || deleteMutation.isPending || resetMutation.isPending || addItemState.open;
  const queuedCount = mutationQueueState.operations.length;
  const showOfflineBanner = !isOnline;
  const showQueuedWhileOffline = showOfflineBanner && queuedCount > 0;
  const showQueuedWhileOnline = isOnline && queuedCount > 0;
  const createDisabled = !isOnline;

  return (
    <>
      <Page maxWidth="narrow">
        <VStack gap={6}>
          {showOfflineBanner ? (
            <Alert variant="info" role="status">
              <WifiOff className="h-4 w-4" aria-hidden="true" />
              <AlertTitle>{t('shopping.latest.offline.title')}</AlertTitle>
              <AlertDescription>
                {showQueuedWhileOffline
                  ? t('shopping.latest.offline.bannerQueued', { count: queuedCount })
                  : t('shopping.latest.offline.banner')}
              </AlertDescription>
            </Alert>
          ) : null}
          {showQueuedWhileOnline ? (
            <Alert variant="info" role="status">
              <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
              <AlertTitle>{t('shopping.latest.offline.syncingTitle')}</AlertTitle>
              <AlertDescription>
                {t('shopping.latest.offline.syncingDescription', { count: queuedCount })}
              </AlertDescription>
            </Alert>
          ) : null}
          {isShowingStaleData ? (
            <Alert variant="info" role="status">
              <AlertDescription>
                {t('shopping.latest.offline.showingCached')}
              </AlertDescription>
            </Alert>
          ) : null}
          <ShoppingHeader
            dateRange={shoppingList?.dateRange ?? null}
            hasList={hasList}
            isResetPending={resetMutation.isPending}
            isDeletePending={deleteMutation.isPending}
            isAddDisabled={addDisabled}
            isOffline={!isOnline}
            onAdd={handleNavigateToAddItem}
            onReset={handleResetList}
            onDelete={handleDeleteList}
            leadingContent={
              hasList ? (
                <ShopSelectorChip
                  value={selectedShopId}
                  onChange={setSelectedShopId}
                />
              ) : null
            }
          />

          <AddItemControl
            disabled={!hasList}
            open={addItemState.open}
            onOpenChange={addItemState.setOpen}
            existingProductIds={existingProductIds}
          />

          {hasList ? (
            <VStack gap={6}>
              {activeGroups.length === 0 ? (
                <InlineStatus loading={false} message={t('shopping.latest.state.allPurchased')} />
              ) : (
                <CategoryGroups
                  groups={activeGroups}
                  fallbackLabel={otherLabel}
                  renderItem={(item) => (
                    <ItemRow
                      key={item.serializedId}
                      item={item}
                      tabIndex={focusedItemId === item.serializedId ? 0 : -1}
                      isSyncing={queuedItemKeys.has(item.serializedId)}
                      onFocus={() => setFocusedItemId(item.serializedId)}
                      onToggleBought={(next) => {
                        handleToggleBought(item, next);
                      }}
                      onOpenDetail={() => handleOpenDetail(item)}
                      onRequestNavigate={(direction) => handleNavigateTo(direction, item.serializedId)}
                    />
                  )}
                />
              )}

              <PurchasedSection
                items={purchasedItems}
                open={purchasedOpen}
                onOpenChange={setPurchasedOpen}
                renderItem={(item) => (
                  <ItemRow
                    key={item.serializedId}
                    item={item}
                    variant="purchased"
                    tabIndex={focusedItemId === item.serializedId ? 0 : -1}
                    isSyncing={queuedItemKeys.has(item.serializedId)}
                    onFocus={() => setFocusedItemId(item.serializedId)}
                    onToggleBought={(next) => {
                      handleToggleBought(item, next);
                    }}
                    onOpenDetail={() => handleOpenDetail(item)}
                    onRequestNavigate={(direction) => handleNavigateTo(direction, item.serializedId)}
                  />
                )}
              />
            </VStack>
          ) : (
            <ShoppingEmptyState
              suggestedRangeLabel={null}
              onCreateList={handleNavigateToCreate}
              onGoToPlanner={handleOpenPlanner}
              isCreatePending={isCreateOverlayOpen}
              isCreateDisabled={createDisabled}
            />
          )}

          <span className="sr-only" aria-live="polite">
            {liveMessage ?? ''}
          </span>
        </VStack>
      </Page>
      <Outlet />
      <ItemDetailOverlay />
    </>
  );
};
