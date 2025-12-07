import React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '../../../../shared/components/ui/form';
import { Input } from '../../../../shared/components/ui/input';
import { FormDialog } from '../../../../shared/components/dialogs';
import { useTranslation } from '../../../../core/i18n';
import { useApiErrorHandler } from '../../../../shared/errors/useApiErrorHandler';
import { createCategoryApiProductsCategoriesPostMutation } from '../../../../api/gen/@tanstack/react-query.gen';
import type { ProductCategoryView } from '../../../../api/gen/types.gen';

interface InlineCreateCategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (category: ProductCategoryView) => void;
}

const createSchema = (t: ReturnType<typeof useTranslation>['t']) =>
  z.object({
    name: z
      .string()
      .min(1, t('productCategories.add.validation.required'))
      .max(120, t('products.form.validation.nameLength'))
      .transform((value) => value.trim()),
  });

type InlineCreateCategoryFormValues = z.infer<ReturnType<typeof createSchema>>;

export const InlineCreateCategoryModal: React.FC<InlineCreateCategoryModalProps> = ({
  isOpen,
  onClose,
  onCreated,
}) => {
  const { t } = useTranslation();
  const schema = React.useMemo(() => createSchema(t), [t]);
  const form = useForm<InlineCreateCategoryFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '' },
  });

  const handleApiError = useApiErrorHandler(form, { showToast: false });

  const mutation = useMutation(createCategoryApiProductsCategoriesPostMutation());

  const handleSubmit = async (e: React.FormEvent) => {
    await form.handleSubmit(async (values) => {
      try {
        const result = await mutation.mutateAsync({
          body: { name: values.name },
        });
        onCreated(result);
        form.reset({ name: '' });
        onClose();
      } catch (error) {
        handleApiError(error);
      }
    })(e);
  };

  React.useEffect(() => {
    if (!isOpen) {
      form.reset({ name: '' });
    }
  }, [form, isOpen]);

  return (
    <FormDialog
      open={isOpen}
      onOpenChange={(open) => (!open ? onClose() : undefined)}
      title={t('products.form.inlineCategory.title')}
      description={t('products.form.inlineCategory.description')}
      cancelText={t('common.cancel')}
      submitText={t('products.form.inlineCategory.submit')}
      submitPendingText={t('products.form.inlineCategory.submitPending')}
      onSubmit={handleSubmit}
      isPending={mutation.isPending}
    >
      <Form {...form}>
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('products.form.inlineCategory.nameLabel')}</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  autoComplete="off"
                  autoFocus
                  placeholder={t('products.form.inlineCategory.namePlaceholder')}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </Form>
    </FormDialog>
  );
};
