import React from 'react';
import type { UseFormReturn } from 'react-hook-form';

import type { ApiTokenInfo, UserProfile } from '../../../../../api/gen/types.gen';
import { useTranslation, type Language } from '../../../../../core/i18n';
import { ConfirmDialog } from '../../../../../shared/components/dialogs';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../../../shared/components/ui/tabs';
import type { ProfileFormValues } from '../types/profileForm.types';
import { ProfileTab } from './tabs/ProfileTab';
import { SecurityTab } from './tabs/SecurityTab';
import { SettingsTab } from './tabs/SettingsTab';
import { VStack } from '../../../../../shared/components/layout';
import { isProfileTabId, type ProfileTabId } from '../constants/profileTabs';

interface LanguageOption {
  value: Language;
  label: string;
}

interface ProfileViewProps {
  form: UseFormReturn<ProfileFormValues>;
  onSubmit: (values: ProfileFormValues) => Promise<void> | void;
  isSubmitting: boolean;
  user: UserProfile;
  onLogout: () => Promise<void> | void;
  onLogoutAll: () => Promise<void> | void;
  onDeleteAccount: () => Promise<void>;
  isLogoutPending: boolean;
  isLogoutAllPending: boolean;
  isDeletePending: boolean;
  language: Language;
  languageOptions: LanguageOption[];
  onLanguageChange: (value: Language) => void;
  formatRelativeTime: (value?: string | null) => string;
  activeTab: ProfileTabId;
  onTabChange: (next: ProfileTabId) => void;
  apiTokenInfo?: ApiTokenInfo;
  apiTokenLoading: boolean;
  apiTokenFetching: boolean;
  lastToken: string | null;
  onCreateToken: () => Promise<void>;
  onRevokeToken: () => Promise<void>;
  createPending: boolean;
  revokePending: boolean;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  form,
  onSubmit,
  isSubmitting,
  user,
  onLogout,
  onLogoutAll,
  onDeleteAccount,
  isLogoutPending,
  isLogoutAllPending,
  isDeletePending,
  language,
  languageOptions,
  onLanguageChange,
  formatRelativeTime,
  activeTab,
  onTabChange,
  apiTokenInfo,
  apiTokenLoading,
  apiTokenFetching,
  lastToken,
  onCreateToken,
  onRevokeToken,
  createPending,
  revokePending,
}) => {
  const { t } = useTranslation();
  const [isDialogOpen, setDialogOpen] = React.useState(false);

  const handleTabChange = React.useCallback(
    (value: string) => {
      if (isProfileTabId(value)) {
        onTabChange(value);
      }
    },
    [onTabChange],
  );

  const handleConfirmDelete = React.useCallback(async () => {
    await onDeleteAccount();
    setDialogOpen(false);
  }, [onDeleteAccount]);

  const handleRequestDelete = React.useCallback(() => {
    setDialogOpen(true);
  }, []);

  return (
    <Tabs value={activeTab} onValueChange={handleTabChange}>
      <VStack gap={6} className="md:flex-row">
      <TabsList className="flex h-auto w-full justify-start md:w-auto md:min-w-[14rem] md:flex-col md:items-stretch md:gap-1 md:bg-transparent md:p-0 [transition:none]">
        <TabsTrigger value="profile" className="flex-1 [transition:background-color_150ms,color_150ms,box-shadow_150ms] md:flex-none md:justify-start">
          {t('profile.tabs.profile')}
        </TabsTrigger>
        <TabsTrigger value="security" className="flex-1 [transition:background-color_150ms,color_150ms,box-shadow_150ms] md:flex-none md:justify-start">
          {t('profile.tabs.security')}
        </TabsTrigger>
        <TabsTrigger value="settings" className="flex-1 [transition:background-color_150ms,color_150ms,box-shadow_150ms] md:flex-none md:justify-start">
          {t('profile.tabs.settings')}
        </TabsTrigger>
      </TabsList>
      <VStack className="flex-1">
        <TabsContent value="profile" className="mt-0">
          <ProfileTab
            form={form}
            onSubmit={onSubmit}
            isSubmitting={isSubmitting}
            user={user}
          />
        </TabsContent>

        <TabsContent value="security" className="mt-0">
          <SecurityTab
            user={user}
            formatRelativeTime={formatRelativeTime}
            onLogout={onLogout}
            onLogoutAll={onLogoutAll}
            onRequestDelete={handleRequestDelete}
            isLogoutPending={isLogoutPending}
            isLogoutAllPending={isLogoutAllPending}
            isDeletePending={isDeletePending}
            apiTokenInfo={apiTokenInfo}
            apiTokenLoading={apiTokenLoading}
            apiTokenFetching={apiTokenFetching}
            lastToken={lastToken}
            onCreateToken={onCreateToken}
            onRevokeToken={onRevokeToken}
            createPending={createPending}
            revokePending={revokePending}
          />
        </TabsContent>

        <TabsContent value="settings" className="mt-0">
          <VStack>
            <SettingsTab
              language={language}
              languageOptions={languageOptions}
              onLanguageChange={onLanguageChange}
            />
          </VStack>
        </TabsContent>
      </VStack>
      </VStack>

      <ConfirmDialog
        open={isDialogOpen}
        onOpenChange={setDialogOpen}
        title={t('profile.security.deleteAccount')}
        description={t('profile.delete.confirmation')}
        confirmText={t('profile.security.deleteAccount')}
        cancelText={t('common.cancel')}
        isPending={isDeletePending}
        variant="destructive"
        onConfirm={handleConfirmDelete}
      />
    </Tabs>
  );
};
