import React from 'react';
import { Link } from '@tanstack/react-router';
import { CheckCircle2 } from 'lucide-react';

import { useTranslation } from '../../../../../core/i18n';
import { Button } from '../../../../../shared/components/ui/button';
import { VStack } from '../../../../../shared/components/layout';

export const ChangePasswordSuccess: React.FC = () => {
  const { t } = useTranslation();

  return (
    <VStack align="center" className="text-center">
      <CheckCircle2 aria-hidden="true" className="h-12 w-12 text-primary" />
      <VStack gap={2}>
        <h3 className="text-lg font-semibold">{t('auth.changePassword.success.title')}</h3>
        <p className="text-sm text-muted-foreground">{t('auth.changePassword.success.message')}</p>
      </VStack>
      <Button asChild>
        <Link to="/me">{t('auth.changePassword.success.cta')}</Link>
      </Button>
    </VStack>
  );
};
