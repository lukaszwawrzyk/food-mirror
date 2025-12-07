import React from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Plus, Star, Store, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { Page, VStack, HStack } from '../../../shared/components/layout';
import { PageHeader } from '../../../shared/components/layout/PageHeader';
import { EmptyStateCard, ListItemCard } from '../../../shared/components/cards';
import { Button } from '../../../shared/components/ui/button';
import { InlineStatus } from '../../../shared/components/feedback/InlineStatus';
import { Alert, AlertDescription, AlertTitle } from '../../../shared/components/ui/alert';
import { ConfirmDialog } from '../../../shared/components/dialogs/ConfirmDialog';
import { useTranslation, type TranslationKey } from '../../../core/i18n';
import { useApiErrorToast } from '../../../shared/errors/useApiErrorToast';
import { useShopsQuery, useDeleteShopMutation } from '../services/shops.queries';
import type { ShopListItemView } from '../../../api/gen/types.gen';

export const ShopsPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const showApiErrorToast = useApiErrorToast();

  const [deleteTarget, setDeleteTarget] = React.useState<ShopListItemView | null>(null);

  const { data: shops, isLoading, isError } = useShopsQuery();
  const deleteMutation = useDeleteShopMutation();

  const handleCreateNew = React.useCallback(() => {
    navigate({ to: '/shops/new' });
  }, [navigate]);

  const handleEdit = React.useCallback(
    (shop: ShopListItemView) => {
      navigate({ to: '/shops/$shopId', params: { shopId: shop.id } });
    },
    [navigate],
  );

  const handleDeleteRequest = React.useCallback((shop: ShopListItemView) => {
    setDeleteTarget(shop);
  }, []);

  const handleDeleteConfirm = React.useCallback(async () => {
    if (!deleteTarget) return;

    deleteMutation.mutate(deleteTarget.id, {
      onSuccess: () => {
        toast.success(t('shops.delete.success' as TranslationKey));
        setDeleteTarget(null);
      },
      onError: (error) => {
        showApiErrorToast(error);
      },
    });
  }, [deleteTarget, deleteMutation, showApiErrorToast, t]);

  const handleDeleteCancel = React.useCallback(() => {
    setDeleteTarget(null);
  }, []);

  return (
    <Page>
      <PageHeader
        title={t('shops.list.title' as TranslationKey)}
        description={t('shops.list.description' as TranslationKey)}
        icon={<Store className="h-6 w-6" />}
        actions={[
          {
            label: t('shops.list.actions.create' as TranslationKey),
            onClick: handleCreateNew,
            variant: 'default',
            icon: <Plus className="h-4 w-4 mr-2" />,
          },
        ]}
      />

      {isError ? (
        <Alert variant="destructive">
          <AlertTitle>{t('shops.list.error.title' as TranslationKey)}</AlertTitle>
          <AlertDescription>{t('shops.list.error.description' as TranslationKey)}</AlertDescription>
        </Alert>
      ) : null}

      {isLoading ? (
        <InlineStatus loading message={t('shops.list.loading' as TranslationKey)} />
      ) : shops && shops.length > 0 ? (
        <VStack gap={2}>
          {shops.map((shop) => (
            <ListItemCard
              key={shop.id}
              interactive
              onClick={() => handleEdit(shop)}
              className="cursor-pointer"
            >
              <HStack className="justify-between items-center py-3 px-4">
                <HStack className="items-center gap-3">
                  <Store className="h-5 w-5 text-muted-foreground" />
                  <VStack gap={0}>
                    <HStack className="items-center gap-2">
                      <span className="font-medium">{shop.name}</span>
                      {shop.isDefault ? (
                        <span className="inline-flex items-center gap-1 text-xs text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                          <Star className="h-3 w-3" />
                          {t('shops.list.defaultBadge' as TranslationKey)}
                        </span>
                      ) : null}
                    </HStack>
                    <span className="text-sm text-muted-foreground">
                      {t('shops.list.categoryCount' as TranslationKey, { count: shop.categoryCount })}
                    </span>
                  </VStack>
                </HStack>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteRequest(shop);
                  }}
                  title={t('shops.list.actions.delete' as TranslationKey)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </HStack>
            </ListItemCard>
          ))}
        </VStack>
      ) : (
        <EmptyStateCard padding="spacious" className="w-full">
          <VStack align="center" gap={4}>
            <Store className="h-12 w-12 text-muted-foreground/60" />
            <p className="text-center text-muted-foreground">
              {t('shops.list.empty' as TranslationKey)}
            </p>
            <Button onClick={handleCreateNew}>
              <Plus className="h-4 w-4 mr-2" />
              {t('shops.list.actions.createFirst' as TranslationKey)}
            </Button>
          </VStack>
        </EmptyStateCard>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && handleDeleteCancel()}
        title={t('shops.delete.title' as TranslationKey)}
        description={t('shops.delete.description' as TranslationKey, { name: deleteTarget?.name ?? '' })}
        cancelText={t('shops.delete.cancel' as TranslationKey)}
        confirmText={t('shops.delete.confirm' as TranslationKey)}
        confirmPendingText={t('shops.delete.pending' as TranslationKey)}
        onConfirm={handleDeleteConfirm}
        isPending={deleteMutation.isPending}
        variant="destructive"
      />
    </Page>
  );
};
