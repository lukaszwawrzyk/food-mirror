import React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { toast } from 'sonner';

import { useAuth } from '../../../../../core/auth/useAuth';
import { Button } from '../../../../../shared/components/ui/button';
import { HStack } from '../../../../../shared/components/layout';
import { Checkbox } from '../../../../../shared/components/ui/checkbox';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '../../../../../shared/components/ui/form';
import { Input } from '../../../../../shared/components/ui/input';
import { PasswordInput } from '../../shared/components/PasswordInput';
import { useTranslation } from '../../../../../core/i18n';
import { useApiErrorHandler } from '../../../../../shared/errors/useApiErrorHandler';
import { FormStack } from '../../../../../shared/components/layout/FormStack';
import { FormToggleCard } from '../../../../../shared/components/form/FormToggleCard';

export type LoginFormValues = {
  email: string;
  password: string;
  remember: boolean;
};

interface LoginFormProps {
  returnTo?: string;
}

export const LoginForm: React.FC<LoginFormProps> = ({ returnTo }) => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { t } = useTranslation();

  const schema = React.useMemo(
    () =>
      z.object({
        email: z
          .string()
          .min(1, t('auth.login.validation.emailRequired'))
          .email(t('auth.login.validation.emailInvalid'))
          .transform((value) => value.trim().toLowerCase()),
        password: z.string().min(1, t('auth.login.validation.passwordRequired')),
        remember: z.boolean().default(true),
      }),
    [t],
  );

  const resolver = React.useMemo(() => zodResolver(schema), [schema]);

  const form = useForm<LoginFormValues>({
    resolver,
    defaultValues: {
      email: '',
      password: '',
      remember: true,
    },
  });

  const handleApiError = useApiErrorHandler(form);

  const handleSubmit = async (values: LoginFormValues) => {
    try {
      await login(
        {
          email: values.email,
          password: values.password,
          userAgent: typeof window !== 'undefined' ? window.navigator.userAgent : undefined,
        },
        values.remember,
      );
      toast.success(t('auth.login.toastSuccess'));
      navigate({ to: returnTo ?? '/' });
    } catch (error) {
      handleApiError(error);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} noValidate>
        <FormStack>
          <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('auth.login.emailLabel')}</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  autoComplete="email"
                  placeholder={t('auth.login.emailPlaceholder')}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <HStack justify="between">
                <FormLabel>{t('auth.login.passwordLabel')}</FormLabel>
              </HStack>
              <FormControl>
                <PasswordInput autoComplete="current-password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="remember"
          render={({ field }) => (
            <FormToggleCard
              label={t('auth.login.rememberLabel')}
              description={t('auth.login.rememberDescription')}
            >
              <FormControl>
                <Checkbox checked={field.value} onCheckedChange={(checked) => field.onChange(Boolean(checked))} />
              </FormControl>
            </FormToggleCard>
          )}
        />

        <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? t('auth.login.submitPending') : t('auth.login.submitLabel')}
        </Button>
        </FormStack>
      </form>
    </Form>
  );
};
