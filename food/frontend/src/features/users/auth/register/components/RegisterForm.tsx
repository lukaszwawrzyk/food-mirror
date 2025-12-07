import React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { toast } from 'sonner';

import { useAuth } from '../../../../../core/auth/useAuth';
import { Button } from '../../../../../shared/components/ui/button';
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
import { AvatarUploader, AvatarValue } from '../../../shared/components/avatar/AvatarUploader';
import { PasswordInput } from '../../shared/components/PasswordInput';
import { useTranslation } from '../../../../../core/i18n';
import { useApiErrorHandler } from '../../../../../shared/errors/useApiErrorHandler';
import { FormStack } from '../../../../../shared/components/layout/FormStack';
import { FormToggleCard } from '../../../../../shared/components/form/FormToggleCard';

export type RegisterFormValues = {
  email: string;
  password: string;
  displayName: string;
  remember: boolean;
  avatar: AvatarValue | null | undefined;
};

interface RegisterFormProps {
  returnTo?: string;
}

export const RegisterForm: React.FC<RegisterFormProps> = ({ returnTo }) => {
  const navigate = useNavigate();
  const { register: registerUser } = useAuth();
  const { t } = useTranslation();

  const avatarSchema = React.useMemo(
    () =>
      z
        .object({
          dataBase64: z.string(),
          mimeType: z.string(),
          width: z.number().optional().nullable(),
          height: z.number().optional().nullable(),
        })
        .nullable()
        .optional(),
    [],
  );

  const schema = React.useMemo(
    () =>
      z.object({
        email: z
          .string()
          .min(1, t('auth.register.validation.emailRequired'))
          .email(t('auth.register.validation.emailInvalid'))
          .transform((value) => value.trim().toLowerCase()),
        password: z.string().min(8, t('auth.register.validation.passwordLength')),
        displayName: z
          .string()
          .min(1, t('auth.register.validation.displayNameRequired'))
          .max(120, t('auth.register.validation.displayNameLength'))
          .transform((value) => value.trim()),
        remember: z.boolean().default(true),
        avatar: avatarSchema,
      }),
    [avatarSchema, t],
  );

  const resolver = React.useMemo(() => zodResolver(schema), [schema]);

  const form = useForm<RegisterFormValues>({
    resolver,
    defaultValues: {
      email: '',
      password: '',
      displayName: '',
      remember: true,
      avatar: null,
    },
  });

  const handleApiError = useApiErrorHandler(form);

  const handleSubmit = async (values: RegisterFormValues) => {
    try {
      await registerUser(
        {
          email: values.email,
          password: values.password,
          displayName: values.displayName,
          avatar: values.avatar
            ? {
                dataBase64: values.avatar.dataBase64,
                mimeType: values.avatar.mimeType,
                width: values.avatar.width ?? undefined,
                height: values.avatar.height ?? undefined,
              }
            : null,
        },
        values.remember,
      );
      toast.success(t('auth.register.toastSuccess'));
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
              <FormLabel>{t('auth.register.emailLabel')}</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  autoComplete="email"
                  placeholder={t('auth.register.emailPlaceholder')}
                  data-test-id="register-email"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="displayName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('auth.register.displayNameLabel')}</FormLabel>
              <FormControl>
                <Input
                  autoComplete="name"
                  placeholder={t('auth.register.displayNamePlaceholder')}
                  data-test-id="register-display-name"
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
              <FormLabel>{t('auth.register.passwordLabel')}</FormLabel>
              <FormControl>
                <PasswordInput autoComplete="new-password" data-test-id="register-password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="avatar"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('auth.register.avatarLabel')}</FormLabel>
              <FormControl>
                <AvatarUploader value={field.value as AvatarValue | null} onChange={field.onChange} />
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
              label={t('auth.register.rememberLabel')}
              description={t('auth.register.rememberDescription')}
            >
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                  data-test-id="register-remember"
                />
              </FormControl>
            </FormToggleCard>
          )}
        />

        <Button
          type="submit"
          className="w-full"
          disabled={form.formState.isSubmitting}
          data-test-id="register-submit"
        >
          {form.formState.isSubmitting ? t('auth.register.submitPending') : t('auth.register.submitLabel')}
        </Button>
        </FormStack>
      </form>
    </Form>
  );
};
