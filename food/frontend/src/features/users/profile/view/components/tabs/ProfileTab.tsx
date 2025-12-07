import React from 'react';
import type { UseFormReturn } from 'react-hook-form';

import type { UserProfile } from '../../../../../../api/gen/types.gen';
import { useTranslation } from '../../../../../../core/i18n';
import { AvatarUploader, type AvatarValue } from '../../../../shared/components/avatar/AvatarUploader';
import { Button } from '../../../../../../shared/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../../../../shared/components/ui/card';
import { HStack, FormStack } from '../../../../../../shared/components/layout';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '../../../../../../shared/components/ui/form';
import { Input } from '../../../../../../shared/components/ui/input';
import { Spinner } from '../../../../../../shared/components/ui/spinner';
import type { ProfileFormValues } from '../../types/profileForm.types';

interface ProfileTabProps {
  form: UseFormReturn<ProfileFormValues>;
  onSubmit: (values: ProfileFormValues) => Promise<void> | void;
  isSubmitting: boolean;
  user: UserProfile;
}

export const ProfileTab: React.FC<ProfileTabProps> = ({
  form,
  onSubmit,
  isSubmitting,
  user,
}) => {
  const { t } = useTranslation();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('profile.header.title')}</CardTitle>
        <CardDescription>{t('profile.header.description')}</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <FormStack>
            <FormField
              control={form.control}
              name="displayName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('profile.form.displayNameLabel')}</FormLabel>
                  <FormControl>
                    <Input placeholder={t('profile.form.displayNamePlaceholder')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormItem>
              <FormLabel>{t('profile.form.emailLabel')}</FormLabel>
              <FormControl>
                <Input defaultValue={user.email} disabled readOnly />
              </FormControl>
            </FormItem>

            <FormField
              control={form.control}
              name="avatar"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('profile.form.avatarLabel')}</FormLabel>
                  <FormControl>
                    <AvatarUploader value={field.value as AvatarValue | null} onChange={field.onChange} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button type="submit" disabled={isSubmitting} className="min-w-[160px] self-start">
              {isSubmitting ? (
                <HStack>
                  <Spinner className="h-4 w-4" />
                  {t('profile.form.submitPending')}
                </HStack>
              ) : (
                t('profile.form.submitLabel')
              )}
            </Button>
            </FormStack>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
};
