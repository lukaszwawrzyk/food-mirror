import React from 'react';
import { Link } from '@tanstack/react-router';
import { CheckCircle2 } from 'lucide-react';

import { Button } from '../../../../shared/components/ui/button';
import { StateCard } from '../../../../shared/components/cards';
import { Page } from '../../../../shared/components/layout/Page';
import { useTranslation } from '../../../../core/i18n';
import { HStack } from '../../../../shared/components/layout';

export const AccountDeletedPage: React.FC = () => {
  const { t } = useTranslation();

  return (
    <Page maxWidth="narrow">
      <StateCard
        className="mx-auto w-full max-w-xl text-center"
        title={t('accountDeleted.title')}
        description={t('accountDeleted.description')}
        icon={
          <HStack justify="center" className="h-14 w-14 rounded-full bg-primary/10 text-primary">
            <CheckCircle2 aria-hidden className="h-7 w-7" />
          </HStack>
        }
        actions={
          <HStack gap={4} className="w-full flex-col items-stretch sm:flex-row sm:items-center">
            <Button asChild className="w-full sm:flex-1">
              <Link to="/register" search={{ returnTo: undefined }}>{t('accountDeleted.createAccount')}</Link>
            </Button>
            <Button asChild variant="ghost" className="w-full sm:flex-1">
              <Link to="/login" search={{ returnTo: undefined }}>{t('accountDeleted.loginAgain')}</Link>
            </Button>
          </HStack>
        }
      />
    </Page>
  );
};
