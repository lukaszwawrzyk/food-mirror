import React from 'react';

import { Page } from '../../../../shared/components/layout/Page';
import {
  DataCard,
  DataCardContent,
  DataCardHeader,
} from '../../../../shared/components/cards/DataCard';
import { useTranslation } from '../../../../core/i18n';
import { ChangePasswordForm } from './components/ChangePasswordForm';
import { ChangePasswordSuccess } from './components/ChangePasswordSuccess';
import { VStack } from '../../../../shared/components/layout';

export const ChangePasswordPage: React.FC = () => {
  const { t } = useTranslation();
  const [isSuccess, setIsSuccess] = React.useState(false);

  const handleSuccess = React.useCallback(() => {
    setIsSuccess(true);
  }, []);

  return (
    <Page maxWidth="narrow">
      <div className="flex w-full justify-center">
        <DataCard className="w-full max-w-lg">
          <DataCardHeader
            title={t('auth.changePassword.title')}
            caption={t('auth.changePassword.description')}
          />
          <DataCardContent className="p-4 md:p-6">
            <VStack gap={6}>
              {isSuccess ? (
                <ChangePasswordSuccess />
              ) : (
                <ChangePasswordForm onSuccess={handleSuccess} />
              )}
            </VStack>
          </DataCardContent>
        </DataCard>
      </div>
    </Page>
  );
};
