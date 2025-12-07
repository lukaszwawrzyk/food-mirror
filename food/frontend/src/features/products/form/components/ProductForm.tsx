import React from 'react';
import type { UseFormReturn } from 'react-hook-form';

import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '../../../../shared/components/ui/form';
import { Input } from '../../../../shared/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../../shared/components/ui/select';
import { useTranslation } from '../../../../core/i18n';
import type { ProductCategoryView, ProductOutput } from '../../../../api/gen/types.gen';
import { CategorySelectorField } from '../../../product_categories';
import { FormStack, Stack, Grid } from '../../../../shared/components/layout';
import type { ProductFormValues } from '../utils/productForm.utils';
import { ProductUnitsEditor } from './ProductUnitsEditor';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../../shared/components/ui/tabs';
import { useStorageLocations } from '../../../storage_locations/list/services/locations.queries';

const NONE_VALUE = '__none__';

interface ProductFormProps {
  mode: 'create' | 'edit';
  form: UseFormReturn<ProductFormValues>;
  onSubmit: (values: ProductFormValues) => void;
  onCancel: () => void;
  onCreateCategory: () => void;
  _createdCategory?: ProductCategoryView | null;
  isSubmitting?: boolean;
  _initialProduct?: (ProductOutput & { categoryName?: string | null }) | null;
}

export const ProductForm: React.FC<ProductFormProps> = ({
  mode,
  form,
  onSubmit,
  onCancel: _onCancel,
  onCreateCategory,
  _createdCategory,
  isSubmitting: _isSubmitting = false,
  _initialProduct = null,
}) => {
  const { t } = useTranslation();
  const selectedCategoryId = form.watch('categoryId');
  const storageLocationsQuery = useStorageLocations();
  const storageLocations = React.useMemo(() => storageLocationsQuery.data ?? [], [storageLocationsQuery.data]);

  const handleStorageLocationChange = React.useCallback(
    (value: string) => {
      // Ignore empty string - Radix Select calls onValueChange('') when value doesn't match any option
      // This happens during loading when storage locations aren't available yet
      if (value === '') {
        return;
      }

      const storageLocationId = value === NONE_VALUE ? null : value;
      form.setValue('storageLocationIdOverride', storageLocationId, {
        shouldDirty: true,
        shouldValidate: true,
      });
    },
    [form],
  );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <Tabs defaultValue="details">
          <TabsList className="mb-4">
            <TabsTrigger value="details">{t('products.form.tabs.details')}</TabsTrigger>
            <TabsTrigger value="units">{t('products.form.tabs.units')}</TabsTrigger>
          </TabsList>

          <TabsContent value="details">
            <FormStack>
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('products.form.nameLabel')}</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder={t('products.form.namePlaceholder')}
                        autoComplete="off"
                        autoFocus={mode === 'create'}
                      />
                    </FormControl>
                    <FormDescription>{t('products.form.nameDescription')}</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="categoryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('products.form.categoryLabel')}</FormLabel>
                    <FormControl>
                      <CategorySelectorField
                        selectedId={selectedCategoryId}
                        onSelect={(categoryId) => {
                          field.onChange(categoryId);
                          form.setValue('categoryId', categoryId, {
                            shouldDirty: true,
                            shouldValidate: true,
                          });
                        }}
                        onCreateCategory={onCreateCategory}
                      />
                    </FormControl>
                    <FormDescription>{t('products.form.categoryDescription')}</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="storageLocationIdOverride"
                render={({ field }) => {
                  const selectedLocation = storageLocations.find(
                    (loc) => loc.id === field.value
                  );
                  const displayValue = field.value
                    ? selectedLocation?.name ?? t('products.form.storageLocationLoading')
                    : t('products.form.storageLocationNone');

                  return (
                    <FormItem>
                      <FormLabel>{t('products.form.storageLocationLabel')}</FormLabel>
                      <FormControl>
                        <Select
                          value={field.value ?? NONE_VALUE}
                          onValueChange={handleStorageLocationChange}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder={t('products.form.storageLocationPlaceholder')}>
                              {displayValue}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value={NONE_VALUE}>
                              {t('products.form.storageLocationNone')}
                            </SelectItem>
                            {storageLocations.map((loc) => (
                              <SelectItem key={loc.id} value={loc.id}>
                                {loc.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormDescription>{t('products.form.storageLocationDescription')}</FormDescription>
                      <FormMessage />
                    </FormItem>
                  );
                }}
              />

              <Stack gap={2}>
                <Grid className="sm:grid-cols-4">
                  <FormField
                    control={form.control}
                    name="kcal"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('products.form.kcalLabel')}</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            inputMode="numeric"
                            autoComplete="off"
                            placeholder={t('products.form.kcalPlaceholder')}
                            value={field.value ?? ''}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="protein"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('products.form.proteinLabel')}</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            inputMode="decimal"
                            autoComplete="off"
                            placeholder={t('products.form.macroPlaceholder')}
                            value={field.value ?? ''}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="fat"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('products.form.fatLabel')}</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            inputMode="decimal"
                            autoComplete="off"
                            placeholder={t('products.form.macroPlaceholder')}
                            value={field.value ?? ''}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="carbs"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('products.form.carbsLabel')}</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            inputMode="decimal"
                            autoComplete="off"
                            placeholder={t('products.form.macroPlaceholder')}
                            value={field.value ?? ''}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </Grid>
                <p className="text-sm text-muted-foreground">
                  {t('products.form.macrosHint')}
                </p>
              </Stack>
            </FormStack>
          </TabsContent>

          <TabsContent value="units">
            <ProductUnitsEditor />
          </TabsContent>
        </Tabs>
      </form>
    </Form>
  );
};
