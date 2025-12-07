import React from 'react';
import { useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { PlusIcon, Trash2Icon } from 'lucide-react';

import { useTranslation } from '../../../../core/i18n';
import { useUnitTypes } from '../../../units';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '../../../../shared/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../../shared/components/ui/select';
import { Input } from '../../../../shared/components/ui/input';
import { Button } from '../../../../shared/components/ui/button';
import { VStack, HStack, Grid } from '../../../../shared/components/layout';
import { Card } from '../../../../shared/components/ui/card';
import type { ProductFormValues } from '../utils/productForm.utils';

export const ProductUnitsEditor: React.FC = () => {
  const { t } = useTranslation();
  const { control } = useFormContext<ProductFormValues>();
  const { data: unitTypes } = useUnitTypes();

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'units',
  });

  // React to live changes within field array for computing defaults
  const units = useWatch({
    control,
    name: 'units',
  });

  const availableUnits = React.useMemo(() => {
    if (!unitTypes || !units) return [];
    
    return units
      .filter(u => u.unitTypeId && u.gramsPerUnit)
      .map(u => {
        const type = unitTypes.find(t => t.id === u.unitTypeId);
        if (!type) return null;
        return {
          id: `${u.unitTypeId}:${u.gramsPerUnit}`,
          name: `${type.name} (${u.gramsPerUnit} g)`
        };
      })
      .filter((u): u is { id: string; name: string } => u !== null);
  }, [unitTypes, units]);

  return (
    <VStack gap={4}>
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium">{t('products.form.units.title')}</h3>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => append({ unitTypeId: '', gramsPerUnit: '' })}
        >
          <PlusIcon className="mr-2 h-4 w-4" />
          {t('products.form.units.add')}
        </Button>
      </div>

      {fields.length === 0 && (
        <p className="text-sm text-muted-foreground">
          {t('products.form.units.empty')}
        </p>
      )}

      <VStack gap={4}>
        {fields.map((field, index) => (
          <Card key={field.id} className="p-3">
            <Grid className="grid-cols-[1fr_1fr_auto] gap-3 items-end">
              <FormField
                control={control}
                name={`units.${index}.unitTypeId`}
                render={({ field: unitField }) => (
                  <FormItem>
                    <FormLabel>{t('products.form.units.typeLabel')}</FormLabel>
                    <Select
                      onValueChange={unitField.onChange}
                      value={unitField.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={t('products.form.units.typePlaceholder')} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {unitTypes?.map((type) => (
                          <SelectItem key={type.id} value={type.id}>
                            {type.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={control}
                name={`units.${index}.gramsPerUnit`}
                render={({ field: gramsField }) => (
                  <FormItem>
                    <FormLabel>{t('products.form.units.gramsLabel')}</FormLabel>
                    <FormControl>
                      <HStack>
                        <Input
                          {...gramsField}
                          inputMode="decimal"
                          placeholder="0"
                        />
                        <span className="text-sm text-muted-foreground self-center">g</span>
                      </HStack>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="text-destructive hover:text-destructive"
                onClick={() => remove(index)}
              >
                <Trash2Icon className="h-4 w-4" />
              </Button>
            </Grid>
          </Card>
        ))}
      </VStack>

      {/* Defaults Section */}
      {fields.length > 0 && (
        <Card className="p-4 mt-4">
          <VStack gap={4}>
            <h4 className="font-medium">{t('products.form.units.defaultsTitle')}</h4>
            <Grid className="grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={control}
                name="defaultCookingUnitId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('products.form.units.defaultCooking')}</FormLabel>
                    <Select
                      onValueChange={(val) => field.onChange(val === 'grams' ? null : val)}
                      value={field.value ?? 'grams'}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="grams">{t('products.form.units.grams')}</SelectItem>
                        {availableUnits.map((u) => (
                          <SelectItem key={u.id} value={u.id}>
                            {u.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={control}
                name="defaultShoppingUnitId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('products.form.units.defaultShopping')}</FormLabel>
                    <Select
                      onValueChange={(val) => field.onChange(val === 'grams' ? null : val)}
                      value={field.value ?? 'grams'}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="grams">{t('products.form.units.grams')}</SelectItem>
                        {availableUnits.map((u) => (
                          <SelectItem key={u.id} value={u.id}>
                            {u.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </Grid>
          </VStack>
        </Card>
      )}
    </VStack>
  );
};
