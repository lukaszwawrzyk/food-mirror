import React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Info } from 'lucide-react';

import { Button } from '../../../../../shared/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '../../../../../shared/components/ui/form';
import { Alert, AlertDescription, AlertTitle } from '../../../../../shared/components/ui/alert';
import { PasswordInput } from '../../shared/components/PasswordInput';
import { useTranslation } from '../../../../../core/i18n';
import { useApiErrorHandler } from '../../../../../shared/errors/useApiErrorHandler';
import { useChangePassword } from '../hooks/useChangePassword';
import { FormStack } from '../../../../../shared/components/layout/FormStack';

interface ChangePasswordFormProps {
  onSuccess: () => void | Promise<void>;
}

interface ChangePasswordFormValues {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

const createChangePasswordSchema = (t: ReturnType<typeof useTranslation>['t']) =>
  z
    .object({
      currentPassword: z.string().min(1, t('auth.changePassword.validation.currentRequired')),
      newPassword: z
        .string()
        .min(8, t('auth.changePassword.validation.newLength'))
        .refine((password) => {
          const hasUpperCase = /[A-Z]/.test(password);
          const hasLowerCase = /[a-z]/.test(password);
          const hasNumber = /\d/.test(password);
          const hasSpecialChar = /[!@#$%^&*()]/.test(password);
          return [hasUpperCase, hasLowerCase, hasNumber, hasSpecialChar].filter(Boolean).length >= 2;
        }, t('auth.changePassword.validation.complexity')),
      confirmPassword: z.string().min(1, t('auth.changePassword.validation.confirmRequired')),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
      message: t('auth.changePassword.validation.confirmMatch'),
      path: ['confirmPassword'],
    });

export const ChangePasswordForm: React.FC<ChangePasswordFormProps> = ({ onSuccess }) => {
  const { t } = useTranslation();

  const schema = React.useMemo(() => createChangePasswordSchema(t), [t]);
  const resolver = React.useMemo(() => zodResolver(schema), [schema]);

  const form = useForm<ChangePasswordFormValues>({
    resolver,
    mode: 'onChange',
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const changePassword = useChangePassword({
    onSuccess: async () => {
      form.reset();
      await onSuccess();
    },
  });

  const handleApiError = useApiErrorHandler(form, { showToast: false });

  const handleSubmit = async (values: ChangePasswordFormValues) => {
    const { currentPassword, newPassword } = values;

    try {
      await changePassword.mutateAsync({ currentPassword, newPassword });
    } catch (error) {
      handleApiError(error);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} noValidate>
        <FormStack>
          <Alert>
          <Info aria-hidden="true" className="h-4 w-4" />
          <AlertTitle>{t('auth.changePassword.alertTitle')}</AlertTitle>
          <AlertDescription>{t('auth.changePassword.alertDescription')}</AlertDescription>
        </Alert>

        <FormField
          control={form.control}
          name="currentPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('auth.changePassword.currentLabel')}</FormLabel>
              <FormControl>
                <PasswordInput
                  autoComplete="current-password"
                  disabled={changePassword.isPending}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="newPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('auth.changePassword.newLabel')}</FormLabel>
              <FormControl>
                <PasswordInput autoComplete="new-password" disabled={changePassword.isPending} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="confirmPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('auth.changePassword.confirmLabel')}</FormLabel>
              <FormControl>
                <PasswordInput autoComplete="new-password" disabled={changePassword.isPending} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="inline-flex">
          <Button type="submit" disabled={changePassword.isPending}>
            {changePassword.isPending ? t('auth.changePassword.submitPending') : t('auth.changePassword.submitLabel')}
          </Button>
        </div>
        </FormStack>
      </form>
    </Form>
  );
};
