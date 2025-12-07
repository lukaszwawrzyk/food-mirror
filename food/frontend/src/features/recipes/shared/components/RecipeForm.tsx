import React from 'react';
import { PlusIcon, ChevronDown } from 'lucide-react';
import { useFieldArray, type UseFormReturn } from 'react-hook-form';

import type { MealSlot, ProductOutput } from '../../../../api/gen/types.gen';
import { useTranslation } from '../../../../core/i18n';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from '../../../../shared/components/ui/form';
import { Checkbox } from '../../../../shared/components/ui/checkbox';
import { Input } from '../../../../shared/components/ui/input';
import { Textarea } from '../../../../shared/components/ui/textarea';
import { Button } from '../../../../shared/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../../shared/components/ui/card';
import { AllowedSlotsMultiSelect } from '../../templates/detail/components/AllowedSlotsMultiSelect';
import {
  computeRecipeNutrients,
  createEmptyIngredient,
  type RecipeFormValues,
} from '../utils/recipeForm.utils';
import { Grid, HStack, VStack } from '../../../../shared/components/layout';
import { IngredientsSection } from './ingredients/IngredientsSection';
import { RecipeImageUploader } from './RecipeImageUploader';
import { Popover, PopoverContent, PopoverTrigger } from '../../../../shared/components/ui/popover';

const EMPTY_PRODUCTS_MAP = new Map<string, ProductOutput>();

interface AllowedSlotsCopy {
  label?: string;
  title?: string;
  description?: string;
  helperText?: string;
}

export interface RecipeFormProps {
  form: UseFormReturn<RecipeFormValues>;
  mode?: 'create' | 'edit';
  renderHeader?: React.ReactNode;
  productsMap?: Map<string, ProductOutput>;
  onProductChange?: (
    index: number,
    product: ProductOutput | null,
    previousId: string | null,
  ) => void;
  showAllowedSlots?: boolean;
  allowedSlots?: MealSlot[];
  allowedSlotsLoading?: boolean;
  allowedSlotsCopy?: AllowedSlotsCopy;
  /**
   * Whether to show the image uploader field.
   * Set to false when editing Recipe (vs RecipeTemplate) as Recipe doesn't support images.
   * @default true
   */
  showImage?: boolean;
  /**
   * Whether to show the Cookidoo name field.
   * Set to false when editing Recipe (vs RecipeTemplate) as Recipe doesn't support Cookidoo integration.
   * @default true
   */
  showCookidooName?: boolean;
  cardTitle?: string;
  className?: string;
}

export const RecipeForm: React.FC<RecipeFormProps> = ({
  form,
  mode = 'create',
  renderHeader,
  productsMap: productsMapProp,
  onProductChange,
  showAllowedSlots = false,
  allowedSlots = [],
  allowedSlotsLoading = false,
  allowedSlotsCopy,
  showImage = true,
  showCookidooName = true,
  cardTitle,
  className,
}) => {
  const { t } = useTranslation();
  const productsMap = productsMapProp ?? EMPTY_PRODUCTS_MAP;
  const portionPresets = React.useMemo(() => ['1', '2', '3', '4', '6', '8'], []);

  const fieldArray = useFieldArray({
    name: 'ingredients',
    control: form.control,
  });

  const ingredientFields = fieldArray.fields;

  const portionCountValue = form.watch('portionCount');
  const portionCountNumber = React.useMemo(() => {
    const parsed = Number.parseFloat(String(portionCountValue ?? '1').replace(',', '.'));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
  }, [portionCountValue]);


  const handleAddIngredient = React.useCallback(() => {
    fieldArray.append(createEmptyIngredient(), { shouldFocus: false });
  }, [fieldArray]);

  const handleRemoveIngredient = React.useCallback(
    (index: number) => {
      const previousId = form.getValues(`ingredients.${index}.productId`) ?? '';
      if (onProductChange && previousId) {
        onProductChange(index, null, previousId);
      }
      fieldArray.remove(index);
    },
    [fieldArray, form, onProductChange],
  );

  const ingredients = form.watch('ingredients');
  const nutrientSummary = computeRecipeNutrients(ingredients ?? [], productsMap, portionCountNumber);

  const allowedSlotsLabel =
    allowedSlotsCopy?.label ?? t('recipes.templates.form.allowedSlots.label');
  const allowedSlotsDescription =
    allowedSlotsCopy?.description ?? t('recipes.templates.form.allowedSlots.description');
  const allowedSlotsHelper = allowedSlotsCopy?.helperText ?? null;

  return (
    <Form {...form}>
      <VStack gap={6} className={className}>
        {renderHeader}

        <Card>
          <CardHeader>
            <CardTitle className="text-xl font-semibold">
              {cardTitle ?? t('recipes.templates.detail.view.overviewTitle')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <VStack gap={6}>
              <Grid gap={6} className="md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('recipes.templates.form.nameLabel')}</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder={t('recipes.templates.form.namePlaceholder')}
                          autoComplete="off"
                          autoFocus={mode === 'create'}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {showAllowedSlots ? (
                  <FormField
                    control={form.control}
                    name="allowedSlotIds"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{allowedSlotsLabel}</FormLabel>
                        <AllowedSlotsMultiSelect
                          slots={allowedSlots}
                          selectedIds={field.value ?? []}
                          onChange={(ids) => field.onChange(ids)}
                          isLoading={allowedSlotsLoading}
                          disabled={allowedSlotsLoading || allowedSlots.length === 0}
                        />
                        <p className="text-sm text-muted-foreground">{allowedSlotsDescription}</p>
                        {allowedSlotsHelper ? (
                          <p className="text-xs text-muted-foreground">{allowedSlotsHelper}</p>
                        ) : null}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ) : null}
              </Grid>

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('recipes.templates.form.notesLabel')}</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        placeholder={t('recipes.templates.form.notesPlaceholder')}
                        rows={4}
                      />
                    </FormControl>
                    <p className="text-sm text-muted-foreground">
                      {t('recipes.templates.form.notesDescription')}
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {showImage ? (
                <FormField
                  control={form.control}
                  name="image"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('recipes.templates.form.imageLabel')}</FormLabel>
                      <FormControl>
                        <RecipeImageUploader
                          value={field.value}
                          onChange={field.onChange}
                          disabled={false}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ) : null}

              {showCookidooName ? (
                <FormField
                  control={form.control}
                  name="cookidooName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('recipes.templates.form.cookidooNameLabel')}</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder={t('recipes.templates.form.cookidooNamePlaceholder')}
                          autoComplete="off"
                        />
                      </FormControl>
                      <p className="text-sm text-muted-foreground">
                        {t('recipes.templates.form.cookidooNameDescription')}
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ) : null}

              <Grid gap={6} className="md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="eatFreshOnly"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>
                          {t('recipes.templates.form.eatFreshOnlyLabel')}
                        </FormLabel>
                        <FormDescription>
                          {t('recipes.templates.form.eatFreshOnlyDescription')}
                        </FormDescription>
                      </div>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="overnightCook"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>
                          {t('recipes.templates.form.overnightCookLabel')}
                        </FormLabel>
                        <FormDescription>
                          {t('recipes.templates.form.overnightCookDescription')}
                        </FormDescription>
                      </div>
                    </FormItem>
                  )}
                />
              </Grid>
            </VStack>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <HStack align="start" justify="between" className="w-full">
              <VStack gap={2}>
                <CardTitle className="text-xl font-semibold">
                  {t('recipes.templates.form.ingredients.title')}
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  {t('recipes.templates.form.ingredients.description')}
                </p>
              </VStack>
              <HStack align="center" gap={4} className="flex-wrap justify-end">
                <FormField
                  control={form.control}
                  name="portionCount"
                  render={({ field }) => (
                    <FormItem className="space-y-1">
                      <div className="flex items-center gap-3">
                        <FormLabel className="text-sm">
                          {t('recipes.templates.form.portions.label')}
                        </FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              type="button"
                              variant="outline"
                              className="h-10 w-[88px] justify-between"
                            >
                              <span className="tabular-nums">{field.value || '–'}</span>
                              <ChevronDown className="h-4 w-4 text-muted-foreground" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent align="start" className="w-64 space-y-3">
                            <FormControl>
                              <Input
                                {...field}
                                inputMode="decimal"
                                autoComplete="off"
                                placeholder={t('recipes.templates.form.portions.placeholder')}
                              />
                            </FormControl>
                            <div className="grid grid-cols-3 gap-2">
                              {portionPresets.map((preset) => (
                                <Button
                                  key={preset}
                                  type="button"
                                  variant={field.value === preset ? 'default' : 'outline'}
                                  className="w-full"
                                  onClick={() => field.onChange(preset)}
                                >
                                  {preset}
                                </Button>
                              ))}
                            </div>
                          </PopoverContent>
                        </Popover>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="button" variant="outline" className="h-10" onClick={handleAddIngredient}>
                  <PlusIcon className="mr-2 h-4 w-4" aria-hidden="true" />
                  {t('recipes.templates.form.ingredients.add')}
                </Button>
              </HStack>
            </HStack>
          </CardHeader>
          <CardContent>
            <IngredientsSection
              form={form}
              ingredientFields={ingredientFields}
              productsMap={productsMap}
              onProductChange={onProductChange}
              onRemove={handleRemoveIngredient}
              nutrientSummary={nutrientSummary}
              portionCount={portionCountNumber}
            />
          </CardContent>
        </Card>
      </VStack>
    </Form>
  );
};
