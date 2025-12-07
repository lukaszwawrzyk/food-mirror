import React from 'react';
import { useNavigate, useParams } from '@tanstack/react-router';
import { ArrowLeft, Store } from 'lucide-react';
import { toast } from 'sonner';

import { Page, VStack, HStack } from '../../../shared/components/layout';
import { PageHeader } from '../../../shared/components/layout/PageHeader';
import { Button } from '../../../shared/components/ui/button';
import { InlineStatus } from '../../../shared/components/feedback/InlineStatus';
import { useTranslation, type TranslationKey } from '../../../core/i18n';
import { useApiErrorToast } from '../../../shared/errors/useApiErrorToast';
import {
  useShopQuery,
  useCreateShopMutation,
  useUpdateShopMutation,
} from '../services/shops.queries';
import { useAllCategories } from '../../product_categories';
import { ShopForm } from './components/ShopForm';
import type { ShopFormValues } from './components/ShopForm';

interface ShopFormPageProps {
  mode: 'create' | 'edit';
}

export const ShopFormPage: React.FC<ShopFormPageProps> = ({ mode }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const showApiErrorToast = useApiErrorToast();
  const params = useParams({ strict: false });
  const shopId = 'shopId' in params ? (params.shopId as string) : undefined;

  const { data: shop, isLoading: isLoadingShop } = useShopQuery(
    mode === 'edit' ? shopId : undefined,
  );
  const { categories: allCategories, isPending: isLoadingCategories } = useAllCategories();

  const createMutation = useCreateShopMutation();
  const updateMutation = useUpdateShopMutation();

  const isLoading = isLoadingShop || isLoadingCategories;
  const isSaving = createMutation.isPending || updateMutation.isPending;

  const handleBack = React.useCallback(() => {
    navigate({ to: '/shops' });
  }, [navigate]);

  const handleSubmit = React.useCallback(
    (values: ShopFormValues) => {
      const categoryOrdering = values.categoryOrdering.map((c) => c.id);

      if (mode === 'create') {
        createMutation.mutate(
          {
            name: values.name,
            isDefault: values.isDefault,
            categoryOrdering,
          },
          {
            onSuccess: () => {
              toast.success(t('shops.form.createSuccess' as TranslationKey));
              navigate({ to: '/shops' });
            },
            onError: (error) => {
              showApiErrorToast(error);
            },
          },
        );
      } else if (shopId) {
        updateMutation.mutate(
          {
            shopId,
            data: {
              name: values.name,
              isDefault: values.isDefault,
              categoryOrdering,
            },
          },
          {
            onSuccess: () => {
              toast.success(t('shops.form.updateSuccess' as TranslationKey));
              navigate({ to: '/shops' });
            },
            onError: (error) => {
              showApiErrorToast(error);
            },
          },
        );
      }
    },
    [mode, shopId, createMutation, updateMutation, navigate, showApiErrorToast, t],
  );

  const initialValues = React.useMemo((): ShopFormValues | undefined => {
    if (mode === 'create') {
      return {
        name: '',
        isDefault: false,
        categoryOrdering: [],
      };
    }

    if (!shop || !allCategories) return undefined;

    // Build category ordering from shop data
    const categoryMap = new Map(allCategories.map((c) => [c.id, c]));
    const orderedCategories = (shop.categoryOrdering ?? [])
      .map((item) => categoryMap.get(item.category.id))
      .filter((c): c is NonNullable<typeof c> => c !== undefined);

    return {
      name: shop.name,
      isDefault: shop.isDefault,
      categoryOrdering: orderedCategories.map((c) => ({ id: c.id, name: c.name })),
    };
  }, [mode, shop, allCategories]);

  const pageTitle = mode === 'create' 
    ? t('shops.form.createTitle' as TranslationKey) 
    : t('shops.form.editTitle' as TranslationKey);

  return (
    <Page maxWidth="narrow">
      <VStack gap={6}>
        <HStack className="items-center gap-4">
          <Button variant="ghost" size="icon" onClick={handleBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <PageHeader
            title={pageTitle}
            icon={<Store className="h-6 w-6" />}
          />
        </HStack>

        {isLoading ? (
          <InlineStatus loading message={t('shops.form.loading' as TranslationKey)} />
        ) : initialValues ? (
          <ShopForm
            initialValues={initialValues}
            allCategories={allCategories ?? []}
            onSubmit={handleSubmit}
            onCancel={handleBack}
            isSubmitting={isSaving}
            submitLabel={mode === 'create' 
              ? t('shops.form.create' as TranslationKey) 
              : t('shops.form.save' as TranslationKey)}
          />
        ) : (
          <InlineStatus message={t('shops.form.notFound' as TranslationKey)} />
        )}
      </VStack>
    </Page>
  );
};
