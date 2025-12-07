import { z } from 'zod';
import { TranslationKey, TranslateParams } from '../../../../core/i18n';

export const createShopFormSchema = (t: (key: TranslationKey, params?: TranslateParams) => string) =>
  z.object({
    name: z.string().min(1, t('shops.form.validation.nameRequired')).max(100),
    isDefault: z.boolean(),
    categoryOrdering: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
      }),
    ),
  });

export type ShopFormValues = z.infer<ReturnType<typeof createShopFormSchema>>;

export const shopFormDefaultValues: ShopFormValues = {
  name: '',
  isDefault: false,
  categoryOrdering: [],
};
